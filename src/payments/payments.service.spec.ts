import { ConfigService } from '@nestjs/config';
import { validate } from 'class-validator';
import { createHmac } from 'node:crypto';
import { Order } from 'mercadopago';
import type { Model } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { PedidosService } from '../pedidos/pedidos.service.js';
import type { Pedido } from '../pedidos/schemas/pedido.schema.js';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

const pedido = {
  numero: 10001,
  codigoAcompanhamento: 'AC-ABCDEF',
  cliente: { nome: 'APRO', email: 'teste@example.com' },
  formaPagamento: 'Pix',
  total: 32.5,
  tentativasPagamento: 1,
  chaveIdempotenciaPagamento: '00112233-4455-4677-8899-aabbccddeeff',
};
const dados = {
  numeroPedido: pedido.numero,
  codigoAcompanhamento: pedido.codigoAcompanhamento,
};

function order(status = 'processed', statusDetail = 'accredited') {
  return {
    id: 'ord_1',
    status,
    status_detail: statusDetail,
    external_reference: '10001-1',
    total_amount: '32.50',
    total_paid_amount: status === 'processed' ? '32.50' : '0.00',
    transactions: {
      payments: [
        {
          id: 'pay_1',
          status,
          status_detail: statusDetail,
          amount: '32.50',
          payment_method: {
            id: 'pix',
            type: 'bank_transfer',
            qr_code: 'pix-copia-e-cola',
          },
        },
      ],
    },
    api_response: { status: 200, headers: {} },
  };
}

function webhook() {
  const ts = Math.floor(Date.now() / 1000);
  const hash = createHmac('sha256', 'segredo-local')
    .update('id:ord_1;request-id:request_1;ts:' + ts + ';')
    .digest('hex');
  return {
    assinatura: 'ts=' + ts + ',v1=' + hash,
    requestId: 'request_1',
    dataId: 'ord_1',
  };
}

function preparar(dadosPedido = {}) {
  const atual = { ...pedido, ...dadosPedido };
  const pedidos = {
    buscarParaPagamento: vi.fn().mockResolvedValue(atual),
    vincularOrderPagamento: vi.fn().mockResolvedValue(atual),
    atualizarStatusPagamento: vi.fn().mockResolvedValue('aprovado'),
    iniciarTentativaPagamento: vi.fn().mockResolvedValue(atual),
    liberarNovaTentativaPagamento: vi.fn(),
  };
  const config = new ConfigService({
    MERCADO_PAGO_ACCESS_TOKEN: 'token-local',
    MERCADO_PAGO_WEBHOOK_SECRET: 'segredo-local',
  });
  return {
    service: new PaymentsService(config, pedidos as unknown as PedidosService),
    pedidos,
  };
}

function simularCriacao(body: object, status = 201) {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json(body, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Pagamento com Mercado Pago', () => {
  it('recupera o código Pix de uma cobrança existente sem criar outra', async () => {
    const { service, pedidos } = preparar({ mercadoPagoOrderId: 'ord_1' });
    vi.spyOn(Order.prototype, 'get').mockResolvedValue(
      order('action_required', 'waiting_payment'),
    );
    const create = simularCriacao({});
    await expect(service.criarPagamento(dados)).resolves.toMatchObject({
      tentativa: 1,
      pix: { qrCode: 'pix-copia-e-cola' },
    });
    expect(create).not.toHaveBeenCalled();
    expect(pedidos.atualizarStatusPagamento).not.toHaveBeenCalled();
  });

  it('registra aprovação na resposta da cobrança com o total e a chave do servidor', async () => {
    const { service, pedidos } = preparar({ tentativaPagamentoEm: new Date() });
    const create = simularCriacao({
      ...order(),
      external_reference: '10001-1-' + pedido.chaveIdempotenciaPagamento,
    });
    await service.criarPagamento(dados);
    const [url, requisicao] = create.mock.calls[0];
    expect(url).toBe('https://api.mercadopago.com/v1/orders');
    expect(JSON.parse(String(requisicao?.body))).toMatchObject({
      total_amount: '32.50',
      payer: { email: 'teste@example.com', first_name: 'APRO' },
    });
    expect(new Headers(requisicao?.headers).get('X-Idempotency-Key')).toBe(
      pedido.chaveIdempotenciaPagamento,
    );
    expect(pedidos.atualizarStatusPagamento).toHaveBeenCalledWith(
      10001,
      1,
      'aprovado',
      'ord_1',
    );
  });

  it('envia apenas o token do cartão ao provedor e registra seu tipo', async () => {
    const { service, pedidos } = preparar({
      formaPagamento: 'Cartão',
      tentativaPagamentoEm: new Date(),
    });
    const retorno = order();
    const create = simularCriacao({
      ...retorno,
      external_reference: '10001-1-' + pedido.chaveIdempotenciaPagamento,
      transactions: {
        payments: [
          {
            ...retorno.transactions.payments[0],
            payment_method: { id: 'visa', type: 'credit_card' },
          },
        ],
      },
    });
    const token = 'a'.repeat(32);
    await service.criarPagamento({
      ...dados,
      token,
      paymentTypeId: 'credit_card',
      paymentMethodId: 'visa',
      installments: 1,
    });
    expect(
      JSON.parse(String(create.mock.calls[0][1]?.body)).transactions.payments[0]
        .payment_method,
    ).toEqual({ id: 'visa', type: 'credit_card', token, installments: 1 });
    expect(pedidos.iniciarTentativaPagamento.mock.calls[0][1]).not.toContain(
      token,
    );
    expect(pedidos.vincularOrderPagamento).toHaveBeenCalledWith(
      10001,
      1,
      'ord_1',
      'pay_1',
      'credito',
    );
  });

  it('registra a cobrança recusada devolvida dentro da resposta HTTP 402', async () => {
    const { service, pedidos } = preparar({
      formaPagamento: 'Cartão',
      tentativaPagamentoEm: new Date(),
    });
    const recusada = order('failed', 'rejected');
    simularCriacao(
      {
        errors: [{ code: 'failed' }],
        data: {
          ...recusada,
          external_reference: '10001-1-' + pedido.chaveIdempotenciaPagamento,
          transactions: {
            payments: [
              {
                ...recusada.transactions.payments[0],
                payment_method: {
                  id: 'master',
                  type: 'credit_card',
                  token: 'token-do-provedor',
                },
              },
            ],
          },
        },
      },
      402,
    );
    await expect(
      service.criarPagamento({
        ...dados,
        token: 'a'.repeat(32),
        paymentTypeId: 'credit_card',
        paymentMethodId: 'master',
      }),
    ).resolves.toEqual({
      orderId: 'ord_1',
      paymentId: 'pay_1',
      tentativa: 1,
      status: 'failed',
      statusDetail: 'rejected',
      pix: undefined,
    });
    expect(pedidos.atualizarStatusPagamento).toHaveBeenCalledWith(
      10001,
      1,
      'recusado',
      'ord_1',
    );
  });

  it('rejeita um número de cartão no campo destinado ao token', async () => {
    const dto = Object.assign(new CreatePaymentDto(), dados, {
      token: '0'.repeat(16),
    });
    expect(await validate(dto)).toEqual([
      expect.objectContaining({ property: 'token' }),
    ]);
  });

  it('recusa webhook com assinatura inválida antes de consultar o provedor', async () => {
    const { service } = preparar();
    const get = vi.spyOn(Order.prototype, 'get');
    await expect(
      service.processarWebhook({ ...webhook(), assinatura: 'ts=123,v1=00' }),
    ).rejects.toMatchObject({ status: 401 });
    expect(get).not.toHaveBeenCalled();
  });

  it('ignora webhook de outra tentativa', async () => {
    const { service, pedidos } = preparar({ tentativasPagamento: 2 });
    vi.spyOn(Order.prototype, 'get').mockResolvedValue(order());
    await expect(service.processarWebhook(webhook())).resolves.toEqual({
      recebido: true,
    });
    expect(pedidos.vincularOrderPagamento).not.toHaveBeenCalled();
  });

  it('recusa aprovação com valor efetivamente pago divergente', async () => {
    const { service, pedidos } = preparar();
    vi.spyOn(Order.prototype, 'get').mockResolvedValue({
      ...order(),
      total_paid_amount: '20.00',
    });
    await expect(service.processarWebhook(webhook())).rejects.toMatchObject({
      status: 409,
    });
    expect(pedidos.atualizarStatusPagamento).not.toHaveBeenCalled();
  });

  it('aceita webhooks simultâneos e enfileira a aprovação uma única vez', async () => {
    let status = 'pendente';
    const findOneAndUpdate = vi.fn((filtro: Record<string, unknown>) => ({
      exec: async () => {
        if (filtro.statusPagamento !== status) return null;
        status = 'aprovado';
        return { ...pedido, statusPagamento: status };
      },
    }));
    const modelo = {
      findOneAndUpdate,
      updateOne: () => ({ exec: async () => ({}) }),
    } as unknown as Model<Pedido>;
    const notificacoes = { enfileirar: vi.fn(), dispararAgora: vi.fn() };
    const pedidos = new PedidosService(
      modelo,
      {} as never,
      {} as never,
      {} as never,
      notificacoes as unknown as NotificationsService,
      {} as never,
    );
    vi.spyOn(pedidos, 'buscarParaPagamento').mockResolvedValue(pedido as never);
    vi.spyOn(pedidos, 'vincularOrderPagamento').mockResolvedValue(
      pedido as never,
    );
    vi.spyOn(Order.prototype, 'get').mockResolvedValue(order());
    const service = new PaymentsService(
      new ConfigService({
        MERCADO_PAGO_ACCESS_TOKEN: 'token-local',
        MERCADO_PAGO_WEBHOOK_SECRET: 'segredo-local',
      }),
      pedidos,
    );

    await expect(
      Promise.all([
        service.processarWebhook(webhook()),
        service.processarWebhook(webhook()),
      ]),
    ).resolves.toEqual([{ recebido: true }, { recebido: true }]);
    expect(notificacoes.enfileirar).toHaveBeenCalledTimes(1);
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        statusPagamento: 'pendente',
        tentativasPagamento: 1,
      }),
      expect.objectContaining({
        $push: expect.objectContaining({ historico: expect.anything() }),
      }),
      { new: true },
    );
  });
});
