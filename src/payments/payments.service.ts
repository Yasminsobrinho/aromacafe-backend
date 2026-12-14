import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InvalidWebhookSignatureError,
  MercadoPagoConfig,
  Order,
  WebhookSignatureValidator,
} from 'mercadopago';
import { createHash } from 'node:crypto';
import { PedidosService } from '../pedidos/pedidos.service.js';
import type { Pedido } from '../pedidos/schemas/pedido.schema.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

type OrderMercadoPago = Omit<Awaited<ReturnType<Order['get']>>, 'api_response'>;
type CorpoOrder = Parameters<Order['create']>[0]['body'];

function statusFinal(order: OrderMercadoPago) {
  const pagamento = order.transactions?.payments?.[0];
  if (
    order.status === 'processed' &&
    order.status_detail === 'accredited' &&
    pagamento?.status === 'processed' &&
    pagamento.status_detail === 'accredited'
  ) {
    return 'aprovado';
  }
  if (
    order.status === 'canceled' ||
    (order.status === 'failed' && order.status_detail === 'expired')
  ) {
    return 'cancelado';
  }
  if (order.status === 'failed' && pagamento?.status === 'failed')
    return 'recusado';
  return undefined;
}

function centavos(valor: string | undefined): number {
  return valor && /^\d+(?:\.\d{1,2})?$/.test(valor)
    ? Math.round(Number(valor) * 100)
    : NaN;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly pedidos: PedidosService,
  ) {}

  private accessToken(): string {
    const accessToken = this.config.get<string>('MERCADO_PAGO_ACCESS_TOKEN');
    if (!accessToken)
      throw new ServiceUnavailableException('Pagamento online indisponível.');
    return accessToken;
  }

  private provedor(): Order {
    return new Order(
      new MercadoPagoConfig({
        accessToken: this.accessToken(),
        options: { timeout: 5000, maxRetries: 0 },
      }),
    );
  }

  private async criarOrder(
    body: CorpoOrder,
    chave: string,
  ): Promise<OrderMercadoPago | undefined> {
    const resposta = await fetch('https://api.mercadopago.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + this.accessToken(),
        'Content-Type': 'application/json',
        'X-Idempotency-Key': chave,
      },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (resposta.ok) return (await resposta.json()) as OrderMercadoPago;
    if (resposta.status === 402) {
      // A cobrança recusada vem em data, que o SDK descarta ao lançar o erro.
      const { data } = (await resposta.json()) as { data?: OrderMercadoPago };
      if (data?.id) return data;
    }
    return undefined;
  }

  async criarPagamento(dados: CreatePaymentDto) {
    let pedido = await this.pedidos.buscarParaPagamento(dados.numeroPedido);
    if (pedido.codigoAcompanhamento !== dados.codigoAcompanhamento) {
      throw new UnauthorizedException('Código de acompanhamento inválido.');
    }
    const pix = pedido.formaPagamento === 'Pix';
    if (!pix && pedido.formaPagamento !== 'Cartão') {
      throw new BadRequestException(
        'Essa forma de pagamento não utiliza o Mercado Pago.',
      );
    }

    const provedor = this.provedor();
    if (
      pedido.mercadoPagoOrderId &&
      dados.tentativaAnterior !== pedido.tentativasPagamento
    ) {
      return this.responder(
        pedido,
        await provedor.get({ id: pedido.mercadoPagoOrderId }),
      );
    }

    const paymentMethod = pix
      ? { id: 'pix', type: 'bank_transfer' }
      : {
          id: dados.paymentMethodId,
          type: dados.paymentTypeId,
          token: dados.token,
          installments: dados.installments ?? 1,
        };

    if (
      !pix &&
      (!paymentMethod.token || !paymentMethod.id || !paymentMethod.type)
    ) {
      throw new BadRequestException('Os dados do cartão estão incompletos.');
    }

    const valor = pedido.total.toFixed(2);
    if (!(centavos(valor) > 0))
      throw new BadRequestException('Total inválido para pagamento online.');

    const assinatura = createHash('sha256')
      .update(JSON.stringify([dados.tentativaAnterior, paymentMethod, valor]))
      .digest('hex');

    if (pedido.mercadoPagoOrderId) {
      const anterior = await provedor.get({ id: pedido.mercadoPagoOrderId });
      await this.registrarResultado(
        pedido,
        anterior,
        pedido.mercadoPagoOrderId,
      );
      if (
        statusFinal(anterior) === 'aprovado' ||
        !statusFinal(anterior) ||
        (anterior.total_paid_amount != null &&
          centavos(anterior.total_paid_amount) !== 0)
      ) {
        return this.resposta(pedido, anterior);
      }
      pedido = await this.pedidos.liberarNovaTentativaPagamento(
        pedido.numero,
        pedido.tentativasPagamento,
        pedido.mercadoPagoOrderId,
        assinatura,
      );
    } else if (
      !pedido.chaveIdempotenciaPagamento &&
      dados.tentativaAnterior !== undefined
    ) {
      throw new ConflictException(
        'A tentativa anterior não corresponde ao pedido.',
      );
    } else {
      pedido = await this.pedidos.iniciarTentativaPagamento(
        pedido.numero,
        assinatura,
      );
    }

    const referencia = this.referencia(pedido);
    const body: CorpoOrder = {
      type: 'online',
      processing_mode: 'automatic',
      ...(pix ? {} : { capture_mode: 'automatic' }),
      total_amount: valor,
      external_reference: referencia,
      payer: {
        email: pedido.cliente.email,
        first_name: pedido.cliente.nome?.trim().split(/\s+/)[0] || undefined,
      },
      transactions: {
        payments: [{ amount: valor, payment_method: paymentMethod }],
      },
    };

    let order: OrderMercadoPago | undefined;
    // A janela curta permite repetir a mesma requisição sem depender da retenção da chave no longo prazo.
    if (
      pedido.chaveIdempotenciaPagamento &&
      pedido.tentativaPagamentoEm &&
      Date.now() - pedido.tentativaPagamentoEm.getTime() < 300_000
    ) {
      try {
        order = await this.criarOrder(body, pedido.chaveIdempotenciaPagamento);
      } catch {
        this.logger.warn(
          'Resultado da criação do pagamento incerto para o pedido ' +
            pedido.numero,
        );
      }
    }
    if (!order?.id && pedido.tentativaPagamentoEm) {
      const inicio = new Date(pedido.tentativaPagamentoEm.getTime() - 60_000);
      try {
        const { data } = await provedor.search({
          options: {
            begin_date: inicio.toISOString(),
            end_date: new Date().toISOString(),
            external_reference: referencia,
          },
        });
        if (
          data?.length === 1 &&
          data[0].external_reference === referencia &&
          data[0].id
        ) {
          order = await this.provedor().get({ id: data[0].id });
        }
      } catch {
        // O webhook também pode recuperar a cobrança pela referência.
      }
    }
    if (!order?.id) {
      throw new ServiceUnavailableException(
        'O Mercado Pago ainda não confirmou a solicitação.',
      );
    }
    return this.responder(pedido, order);
  }

  async processarWebhook(dados: {
    assinatura: string;
    requestId: string;
    dataId: string;
  }) {
    const secret = this.config.get<string>('MERCADO_PAGO_WEBHOOK_SECRET');
    if (!secret)
      throw new ServiceUnavailableException(
        'Webhook de pagamentos indisponível.',
      );
    if (
      !dados.assinatura ||
      !dados.requestId ||
      typeof dados.dataId !== 'string' ||
      !/^[a-z0-9_-]{1,100}$/i.test(dados.dataId)
    ) {
      throw new BadRequestException('Dados da notificação incompletos.');
    }
    try {
      WebhookSignatureValidator.validate({
        xSignature: dados.assinatura,
        xRequestId: dados.requestId,
        dataId: dados.dataId.toLowerCase(),
        secret,
      });
    } catch (erro) {
      if (erro instanceof InvalidWebhookSignatureError) {
        throw new UnauthorizedException('Assinatura do webhook inválida.');
      }
      throw erro;
    }

    const order = await this.provedor().get({ id: dados.dataId });
    const referencia = order.external_reference ?? '';
    const partes = /^(\d+)-(\d+)(?:-[a-f0-9-]{36})?$/i.exec(referencia);
    if (!partes) return { recebido: true };

    let pedido: Pedido;
    try {
      pedido = await this.pedidos.buscarParaPagamento(Number(partes[1]));
    } catch (erro) {
      if (erro instanceof NotFoundException) return { recebido: true };
      throw erro;
    }

    if (
      pedido.tentativasPagamento === Number(partes[2]) &&
      pedido.chaveIdempotenciaPagamento &&
      this.referencia(pedido) === referencia
    ) {
      await this.registrarResultado(pedido, order, dados.dataId);
    }
    return { recebido: true };
  }

  private referencia(pedido: Pedido): string {
    const prefixo = pedido.numero + '-' + pedido.tentativasPagamento;
    return pedido.tentativaPagamentoEm
      ? prefixo + '-' + pedido.chaveIdempotenciaPagamento
      : prefixo;
  }

  private async responder(pedido: Pedido, order: OrderMercadoPago) {
    await this.registrarResultado(pedido, order, pedido.mercadoPagoOrderId);
    return this.resposta(pedido, order);
  }

  private resposta(pedido: Pedido, order: OrderMercadoPago) {
    const pagamento = order.transactions?.payments?.[0];
    const metodo = pagamento?.payment_method;
    return {
      orderId: order.id,
      paymentId: pagamento?.id,
      tentativa: pedido.tentativasPagamento,
      status: order.status,
      statusDetail: order.status_detail,
      pix:
        pedido.formaPagamento === 'Pix' && !statusFinal(order)
          ? {
              qrCode: metodo?.qr_code,
              qrCodeBase64: metodo?.qr_code_base64,
              ticketUrl: metodo?.ticket_url,
            }
          : undefined,
    };
  }

  private async registrarResultado(
    pedido: Pedido,
    order: OrderMercadoPago,
    idEsperado?: string,
  ) {
    const pagamento = order.transactions?.payments?.[0];
    const metodo = pagamento?.payment_method;
    const esperado = Math.round(pedido.total * 100);
    const tipoCartao =
      metodo?.type === 'credit_card'
        ? 'credito'
        : metodo?.type === 'debit_card'
          ? 'debito'
          : undefined;
    const metodoValido =
      pedido.formaPagamento === 'Pix'
        ? metodo?.id === 'pix' && metodo.type === 'bank_transfer'
        : pedido.formaPagamento === 'Cartão' && !!tipoCartao;

    if (
      !order.id ||
      (idEsperado && order.id !== idEsperado) ||
      (pedido.mercadoPagoOrderId && pedido.mercadoPagoOrderId !== order.id) ||
      order.external_reference !== this.referencia(pedido) ||
      (order.currency && order.currency !== 'BRL') ||
      !Number.isSafeInteger(esperado) ||
      esperado <= 0 ||
      centavos(order.total_amount) !== esperado ||
      order.transactions?.payments?.length !== 1 ||
      !pagamento?.id ||
      centavos(pagamento.amount) !== esperado ||
      !metodoValido
    ) {
      throw new ConflictException(
        'A cobrança do Mercado Pago não corresponde ao pedido.',
      );
    }

    const status = statusFinal(order);
    if (
      status === 'aprovado' &&
      (centavos(order.total_paid_amount) !== esperado ||
        (pagamento.paid_amount != null &&
          centavos(pagamento.paid_amount) !== esperado))
    ) {
      throw new ConflictException(
        'O valor pago não corresponde ao total do pedido.',
      );
    }

    const vinculado = await this.pedidos.vincularOrderPagamento(
      pedido.numero,
      pedido.tentativasPagamento,
      order.id,
      pagamento.id,
      tipoCartao,
    );
    if (status && vinculado) {
      await this.pedidos.atualizarStatusPagamento(
        pedido.numero,
        pedido.tentativasPagamento,
        status,
        order.id,
      );
    }
  }
}
