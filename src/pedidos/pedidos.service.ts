import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, type ClientSession } from 'mongoose';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

import { Pedido, type PedidoDocument } from './schemas/pedido.schema.js';
import { CreatePedidoDto } from './dto/create-pedido.dto.js';
import { PedidoCriadoDto } from './dto/pedido-response.dto.js';
import {
  PedidoStatus,
  proximosStatus,
  STATUS,
  STATUS_LABEL,
  statusEncerrado,
  TipoEntrega,
} from './pedido-status.js';

import { Food } from '../foods/schemas/food.schema.js';
import { Drink } from '../drinks/schemas/drink.schema.js';

import { DeliveryService } from '../delivery/delivery.service.js';
import { arredondar } from '../delivery/delivery.rules.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ReversaoOrderService } from '../payments/reversao-order.service.js';
import { calcularDescontoCupom } from './cupons.js';

// sem O/0/I/1/L para não confundir quando o cliente digita
const ALFABETO_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const novoCodigoAcompanhamento = (): string =>
  'AC-' +
  Array.from(
    randomBytes(12),
    (b) => ALFABETO_CODIGO[b % ALFABETO_CODIGO.length],
  ).join('');

const PREVISAO_RETIRADA_MIN = (): number =>
  Number(process.env.PICKUP_ETA_MIN ?? 15);

const hashChaveResumo = (chave: string) => createHash('sha256').update(chave).digest('hex');

function podeCancelarDiretamente(pedido: Pick<Pedido, 'status' | 'formaPagamento' | 'statusPagamento' | 'chaveIdempotenciaPagamento' | 'mercadoPagoOrderId'>): boolean {
  if (pedido.formaPagamento === 'Dinheiro') return pedido.status === 'recebido';
  if (pedido.status === 'recebido') return pedido.statusPagamento === 'aprovado' && !!pedido.mercadoPagoOrderId;
  if (pedido.status !== 'aguardando_pagamento') return false;
  if (pedido.statusPagamento === 'recusado' || pedido.statusPagamento === 'cancelado') return true;
  return pedido.statusPagamento === 'pendente' && (!!pedido.mercadoPagoOrderId || !pedido.chaveIdempotenciaPagamento);
}

@Injectable()
export class PedidosService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PedidosService.name);
  private timerNotificacoes?: NodeJS.Timeout;

  async onModuleInit(): Promise<void> {
    await this.pedidoModel.init();
    this.timerNotificacoes = setInterval(() => {
      void this.reenfileirarNotificacoes();
      void this.reconciliarCancelamentos();
    }, 30_000);
    this.timerNotificacoes.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timerNotificacoes);
  }

  private async reenfileirarNotificacoes(): Promise<void> {
    try {
      const pedidos = await this.pedidoModel
        .find({ 'notificacoesPendentes.0': { $exists: true } })
        .sort({ updatedAt: 1 })
        .limit(50)
        .exec();
      for (const pedido of pedidos) {
        for (const evento of pedido.notificacoesPendentes) {
          await this.notificar(pedido, evento.status as PedidoStatus, evento.nota);
        }
      }
    } catch {
      this.logger.error('Não foi possível consultar as notificações pendentes dos pedidos.');
    }
  }

  async buscarParaPagamento(numero: number) {
    const pedido = await this.pedidoModel.findOne({ numero }).exec();

    if (!pedido) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    return pedido;
  }

  private async reconciliarCancelamentos(): Promise<void> {
    try {
      const atrasados = await this.pedidoModel.find({
        chaveCancelamento: { $exists: true },
        status: { $in: ['aguardando_pagamento', 'recebido'] },
        updatedAt: { $lt: new Date(Date.now() - 60_000) },
      }).select('+chaveCancelamento +estoqueReservado').sort({ updatedAt: 1 }).limit(5).exec();

      await Promise.all(atrasados.map(async (pedido) => {
        const chave = pedido.chaveCancelamento;
        if (!chave) return;
        const reservado = await this.pedidoModel.updateOne(
          { _id: pedido._id, chaveCancelamento: chave, updatedAt: pedido.updatedAt },
          { $currentDate: { updatedAt: true } },
          { timestamps: false },
        ).exec();
        if (reservado.modifiedCount === 1) await this.concluirCancelamento(pedido, chave);
      }));
    } catch {
      this.logger.warn('Ainda há cancelamentos aguardando confirmação.');
    }
  }

  // REGISTRAR UMA NOVA TENTATIVA DE PAGAMENTO
  async iniciarTentativaPagamento(numero: number, assinatura: string) {
    const pedido = await this.buscarParaPagamento(numero);

    if (!['Cartão', 'Pix'].includes(pedido.formaPagamento)) {
      throw new BadRequestException(
        'Essa forma de pagamento não utiliza o Mercado Pago.',
      );
    }

    if (pedido.status !== 'aguardando_pagamento') {
      throw new ConflictException('Este pedido não está aguardando pagamento.');
    }

    if (pedido.statusPagamento !== 'pendente') {
      throw new ConflictException(
        'O pagamento deste pedido já foi processado.',
      );
    }

    if (pedido.chaveIdempotenciaPagamento && pedido.assinaturaTentativaPagamento === assinatura) {
      return pedido;
    }

    if (pedido.mercadoPagoOrderId || pedido.chaveIdempotenciaPagamento) {
      throw new ConflictException(
        'Já existe uma tentativa de pagamento para este pedido.',
      );
    }

    const chaveIdempotencia = randomUUID();

    const atualizado = await this.pedidoModel
      .findOneAndUpdate(
        {
          _id: pedido._id,
          status: 'aguardando_pagamento',
          statusPagamento: 'pendente',
          mercadoPagoOrderId: { $exists: false },
          chaveIdempotenciaPagamento: { $exists: false },
          chaveCancelamento: { $exists: false },
        },
        {
          $inc: {
            tentativasPagamento: 1,
          },
          $set: {
            chaveIdempotenciaPagamento: chaveIdempotencia,
            assinaturaTentativaPagamento: assinatura,
            tentativaPagamentoEm: new Date(),
          },
        },
        { new: true },
      )
      .exec();

    if (!atualizado) {
      throw new ConflictException(
        'Já existe outra operação de pagamento para este pedido.',
      );
    }

    return atualizado;
  }

  // VINCULAR A ORDER À TENTATIVA ATUAL
  async vincularOrderPagamento(
    numero: number,
    numeroTentativa: number,
    mercadoPagoOrderId: string,
    mercadoPagoPaymentId?: string,
    tipoCartao?: 'credito' | 'debito',
  ) {
    const atualizado = await this.pedidoModel
      .findOneAndUpdate(
        {
          numero,
          tentativasPagamento: numeroTentativa,
          status: 'aguardando_pagamento',
          statusPagamento: 'pendente',
          chaveIdempotenciaPagamento: { $exists: true },
          $or: [
            { mercadoPagoOrderId: { $exists: false } },
            { mercadoPagoOrderId },
          ],
        },
        {
          $set: {
            mercadoPagoOrderId,
            ...(mercadoPagoPaymentId ? { mercadoPagoPaymentId } : {}),
            ...(tipoCartao ? { tipoCartao } : {}),
          },
        },
        { new: true },
      )
      .exec();

    if (!atualizado) {
      // Verificar se a Order já foi vinculada pelo webhook
      const existente = await this.pedidoModel
        .findOne({
          numero,
          tentativasPagamento: numeroTentativa,
        })
        .exec();

      if (existente && existente.mercadoPagoOrderId !== mercadoPagoOrderId) {
        throw new ConflictException('A tentativa está vinculada a outra cobrança.');
      }
      return existente;
    }

    return atualizado;
  }

  // PREPARAR UMA NOVA TENTATIVA APÓS RECUSA OU CANCELAMENTO
  async liberarNovaTentativaPagamento(
    numero: number,
    numeroTentativa: number,
    mercadoPagoOrderId: string,
    assinatura: string,
  ) {
    const atualizado = await this.pedidoModel
      .findOneAndUpdate(
        {
          numero,
          tentativasPagamento: numeroTentativa,
          mercadoPagoOrderId,
          status: 'aguardando_pagamento',
          statusPagamento: {
            $in: ['recusado', 'cancelado'],
          },
          chaveCancelamento: { $exists: false },
        },
        {
          $inc: { tentativasPagamento: 1 },
          $set: {
            statusPagamento: 'pendente',
            chaveIdempotenciaPagamento: randomUUID(),
            assinaturaTentativaPagamento: assinatura,
            tentativaPagamentoEm: new Date(),
          },
          $unset: {
            mercadoPagoOrderId: '',
            mercadoPagoPaymentId: '',
            tipoCartao: '',
          },
        },
        { new: true },
      )
      .exec();

    if (!atualizado) {
      throw new ConflictException(
        'Não foi possível liberar uma nova tentativa de pagamento.',
      );
    }

    return atualizado;
  }

  constructor(
    @InjectModel(Pedido.name)
    private readonly pedidoModel: Model<Pedido>,

    @InjectModel(Food.name)
    private readonly foodModel: Model<Food>,

    @InjectModel(Drink.name)
    private readonly drinkModel: Model<Drink>,

    private readonly delivery: DeliveryService,
    private readonly notificacoes: NotificationsService,
    private readonly reversao: ReversaoOrderService,
  ) {}

  async create(dto: CreatePedidoDto): Promise<PedidoCriadoDto> {
    const pagamentoEmDinheiro = dto.formaPagamento === 'Dinheiro';
    if (!pagamentoEmDinheiro && !process.env.MERCADO_PAGO_ACCESS_TOKEN) {
      throw new ServiceUnavailableException('Pagamento online indisponível.');
    }
    const itensCalculados = [];
    const estoqueItens: { tipo: 'food' | 'drink'; id: string; quantidade: number }[] = [];

    for (const item of dto.itens) {
      let nome: string;
      let preco: number;

      if (item.tipo === 'food') {
        const produto = await this.foodModel.findById(item.produtoId).lean().exec();

        if (!produto) {
          throw new NotFoundException(
            `Comida não encontrada: ${item.produtoId}`,
          );
        }

        nome = produto.nome;
        preco = produto.preco;
        if (typeof produto.estoque === 'number') estoqueItens.push({ tipo: 'food', id: item.produtoId, quantidade: item.quantidade });
      } else {
        const produto = await this.drinkModel.findById(item.produtoId).lean().exec();

        if (!produto) {
          throw new NotFoundException(
            `Bebida não encontrada: ${item.produtoId}`,
          );
        }

        nome = produto.name;
        preco = produto.price;
        if (typeof produto.estoque === 'number') estoqueItens.push({ tipo: 'drink', id: item.produtoId, quantidade: item.quantidade });
      }

      if (!Number.isFinite(preco) || preco < 0) {
        throw new BadRequestException('Preço inválido no cadastro do produto.');
      }

      itensCalculados.push({
        produtoId: item.produtoId,
        tipo: item.tipo,
        nome,
        preco,
        quantidade: item.quantidade,
      });
    }

    const subtotal = arredondar(
      itensCalculados.reduce(
        (soma, item) => soma + item.preco * item.quantidade,
        0,
      ),
    );

    // Desconto: o front manda só o código do cupom e o back calcula o valor.
    const cupom = calcularDescontoCupom(dto.cupom, subtotal);
    if (!cupom.valido) {
      throw new BadRequestException('Cupom inválido.');
    }
    const desconto = cupom.desconto;

    // ---- Entrega: valida a área atendida e calcula o frete no servidor ----
    const tipoEntrega: TipoEntrega = dto.tipoEntrega ?? 'entrega';
    const subtotalLiquido = arredondar(subtotal - desconto); // base do mínimo e do frete grátis

    let taxaEntrega = 0;
    let zonaEntrega: string | undefined;
    let previsaoMinutos = PREVISAO_RETIRADA_MIN();
    let bairro = dto.bairro;
    let cep = dto.cep;

    if (tipoEntrega === 'entrega') {
      const cotacao = await this.delivery.cotar({
        cep: dto.cep,
        bairro: dto.bairro,
        subtotal: subtotalLiquido,
      });

      if (!cotacao.atendida) {
        throw new UnprocessableEntityException(cotacao.motivo);
      }
      if (!cotacao.podeFinalizar) {
        throw new UnprocessableEntityException(
          `${cotacao.motivo}. Faltam R$ ${cotacao.faltaParaMinimo.toFixed(2).replace('.', ',')} para o mínimo.`,
        );
      }
      taxaEntrega = cotacao.taxa;
      zonaEntrega = cotacao.zona?.nome;
      previsaoMinutos = cotacao.previsaoMin ?? previsaoMinutos;
      bairro = cotacao.bairro ?? dto.bairro;
      cep = cotacao.cep ?? dto.cep;
    }

    const total = arredondar(subtotalLiquido + taxaEntrega);

    if (
      dto.formaPagamento === 'Dinheiro' &&
      dto.valorTroco !== undefined &&
      dto.valorTroco <= total
    ) {
      throw new BadRequestException(
        'O valor para o troco deve ser maior que o total.',
      );
    }

    const statusInicial = pagamentoEmDinheiro
      ? 'recebido'
      : 'aguardando_pagamento';

    const chaveResumo = randomBytes(32).toString('base64url');

    const dadosPedido = {
      cliente: {
        nome: dto.nome,
        email: dto.email,
        telefone: dto.telefone,
        receberWhatsApp: dto.receberWhatsApp === true,
        cep,
        endereco: dto.endereco,
        numero: dto.numero,
        bairro,
        complemento: dto.complemento,
      },
      itens: itensCalculados,
      formaPagamento: dto.formaPagamento,
      statusPagamento: 'pendente',
      valorTroco: dto.valorTroco,
      subtotal,
      desconto,
      total,
      tipoEntrega,
      zonaEntrega,
      taxaEntrega,
      previsaoMinutos,
      status: statusInicial,
      historico: [{ status: statusInicial, em: new Date() }],
      notificacoesPendentes: pagamentoEmDinheiro ? [{ status: 'recebido' }] : [],
      chaveResumoHash: hashChaveResumo(chaveResumo),
    };

    // Só baixa estoque de produtos com contagem registrada no banco.
    const baixasAplicadas: typeof estoqueItens = [];
    let pedido: PedidoDocument;
    try {
      for (const item of estoqueItens) {
        const baixado = await this.movimentarEstoque(item.tipo, item.id, -item.quantidade);
        if (baixado.modifiedCount !== 1) {
          throw new BadRequestException(
            'Estoque insuficiente para o produto ' + item.id + '.',
          );
        }
        baixasAplicadas.push(item);
      }
      pedido = await this.salvarNovoPedido({ ...dadosPedido, estoqueReservado: baixasAplicadas });
    } catch (erro) {
      const reposicoes = await Promise.allSettled(baixasAplicadas.map((item) =>
        this.movimentarEstoque(item.tipo, item.id, item.quantidade),
      ));
      if (reposicoes.some((resultado) => resultado.status === 'rejected' || resultado.value.modifiedCount !== 1)) {
        this.logger.error('Não foi possível repor todo o estoque após falha ao criar o pedido.');
      }
      throw erro;
    }

    if (pagamentoEmDinheiro) {
      await this.notificar(pedido, 'recebido');
    }

    return {
      numero: pedido.numero,
      total: pedido.total,
      desconto: pedido.desconto,
      subtotal: pedido.subtotal,
      taxaEntrega: pedido.taxaEntrega,
      previsaoMinutos: pedido.previsaoMinutos,
      codigoAcompanhamento: pedido.codigoAcompanhamento!,
      chaveResumo,
    };
  }

  private movimentarEstoque(tipo: 'food' | 'drink', id: string, variacao: number, session?: ClientSession) {
    const filtro = { _id: id, ...(variacao < 0 ? { estoque: { $gte: -variacao } } : {}) };
    const alteracao = { $inc: { estoque: variacao } };
    return tipo === 'food'
      ? this.foodModel.updateOne(filtro, alteracao, { session }).exec()
      : this.drinkModel.updateOne(filtro, alteracao, { session }).exec();
  }

  private async salvarNovoPedido(dados: Partial<Pedido>) {
    for (let tentativa = 0; tentativa < 10; tentativa++) {
      const ultimo = await this.pedidoModel.findOne().sort({ numero: -1 }).select('numero').lean().exec();
      try {
        return await this.pedidoModel.create({
          ...dados,
          numero: Math.max(ultimo?.numero ?? 0, 10000) + 1,
          codigoAcompanhamento: novoCodigoAcompanhamento(),
        });
      } catch (erro) {
        if ((erro as { code?: number }).code !== 11000) throw erro;
      }
    }
    throw new ConflictException('Não foi possível reservar o número do pedido. Tente novamente.');
  }

  // ---------- Acompanhamento (público) ----------

  async acompanhar(codigo: string, chaveResumo?: string) {
    const p = await this.pedidoModel
      .findOne({ codigoAcompanhamento: codigo.trim().toUpperCase() })
      .select('+chaveResumoHash +chaveCancelamento')
      .lean()
      .exec();

    if (!p) {
      throw new NotFoundException('Pedido não encontrado');
    }

    const status = p.status as PedidoStatus;

    const recebidoEm = p.historico?.find((evento) => evento.status === 'recebido')?.em ?? p.createdAt;
    const previsaoEm =
      p.previsaoMinutos && recebidoEm && status !== 'aguardando_pagamento' && !statusEncerrado(status)
        ? new Date(recebidoEm.getTime() + p.previsaoMinutos * 60_000)
        : null;

    const hashRegistrado = p.chaveResumoHash;
    const podeVerResumo =
      hashRegistrado && /^[a-f0-9]{64}$/.test(hashRegistrado) &&
      chaveResumo && /^[\w-]{43}$/.test(chaveResumo) &&
      timingSafeEqual(
        Buffer.from(hashRegistrado, 'hex'),
        Buffer.from(hashChaveResumo(chaveResumo), 'hex'),
      );

    return {
      codigo: p.codigoAcompanhamento,
      numero: p.numero,
      cliente: p.cliente.nome.trim().split(/\s+/)[0],
      ...(podeVerResumo ? {
        podeCancelar: podeCancelarDiretamente(p),
        cancelamentoPendente: !!p.chaveCancelamento && status !== 'cancelado',
        dadosCliente: {
          nome: p.cliente.nome,
          ...(p.tipoEntrega === 'retirada' ? {} : {
            endereco: p.cliente.endereco,
            numero: p.cliente.numero,
            complemento: p.cliente.complemento,
            bairro: p.cliente.bairro,
            cep: p.cliente.cep,
          }),
        },
      } : {}),
      receberWhatsApp: p.cliente.receberWhatsApp === true,
      tipoEntrega: p.tipoEntrega ?? 'entrega',
      status,
      statusLabel: STATUS_LABEL[status],

      // INFORMAÇÕES DO PAGAMENTO
      formaPagamento: p.formaPagamento,
      statusPagamento: p.statusPagamento ?? 'pendente',
      tentativaPagamento: p.tentativasPagamento ?? 0,
      tipoCartao: p.tipoCartao ?? null,

      previsaoEm,

      eventos: (p.historico ?? []).map((h) => ({
        status: h.status,
        label: STATUS_LABEL[h.status as PedidoStatus] ?? h.status,
        nota: h.nota ?? null,
        em: h.em,
      })),

      itens: p.itens.map((i) => ({
        nome: i.nome,
        quantidade: i.quantidade,
        preco: i.preco,
      })),

      subtotal: p.subtotal,
      desconto: p.desconto,
      taxaEntrega: p.taxaEntrega ?? 0,
      total: p.total,
    };
  }

  async cancelarPeloCliente(codigo: string, chaveResumo?: string) {
    if (!chaveResumo || !/^[\w-]{43}$/.test(chaveResumo)) {
      throw new NotFoundException('Pedido não encontrado.');
    }

    const filtroPrivado = {
      codigoAcompanhamento: codigo.trim().toUpperCase(),
      chaveResumoHash: hashChaveResumo(chaveResumo),
    };
    const pedido = await this.pedidoModel.findOne(filtroPrivado).select('+chaveCancelamento +estoqueReservado').exec();
    if (!pedido) throw new NotFoundException('Pedido não encontrado.');

    if (pedido.status === 'cancelado') return this.acompanhar(codigo, chaveResumo);
    if (!podeCancelarDiretamente(pedido)) {
      throw new ConflictException('Este pedido não pode ser cancelado por aqui. Fale com a loja.');
    }

    const chave = pedido.chaveCancelamento ?? randomUUID();
    if (!pedido.chaveCancelamento) {
      const bloqueado = await this.pedidoModel.updateOne({
          ...filtroPrivado,
          chaveCancelamento: { $exists: false },
          status: pedido.status,
          statusPagamento: pedido.statusPagamento,
          chaveIdempotenciaPagamento: pedido.chaveIdempotenciaPagamento ?? { $exists: false },
          mercadoPagoOrderId: pedido.mercadoPagoOrderId ?? { $exists: false },
        }, { $set: { chaveCancelamento: chave } }).exec();
      if (bloqueado.modifiedCount !== 1) {
        throw new ConflictException('O pedido mudou enquanto você confirmava. Confira o status e tente novamente.');
      }
    }

    await this.concluirCancelamento(pedido, chave);
    return this.acompanhar(codigo, chaveResumo);
  }

  private async concluirCancelamento(pedido: PedidoDocument, chave: string) {
    const houveCobranca = pedido.formaPagamento !== 'Dinheiro' && pedido.mercadoPagoOrderId
      && ['pendente', 'aprovado'].includes(pedido.statusPagamento);
    const statusPagamento = houveCobranca
      ? await this.reversao.reverter(pedido.mercadoPagoOrderId!, pedido.total, chave)
      : 'cancelado';
    const nota = statusPagamento === 'estornado'
      ? 'Pedido cancelado pelo cliente. Estorno confirmado pelo Mercado Pago.'
      : 'Pedido cancelado pelo cliente.';
    const atualizar = (session?: ClientSession) => this.pedidoModel.findOneAndUpdate(
      { _id: pedido._id, chaveCancelamento: chave, status: { $in: ['aguardando_pagamento', 'recebido'] } },
      {
        $set: { status: 'cancelado', statusPagamento },
        $unset: { chaveCancelamento: '' },
        $push: {
          historico: { status: 'cancelado', nota, em: new Date() },
          notificacoesPendentes: { status: 'cancelado', nota },
        },
      },
      { returnDocument: 'after', session },
    ).exec();

    const reservado = pedido.estoqueReservado ?? [];
    const cancelado = reservado.length ? await this.pedidoModel.db.transaction(async (session) => {
      const canceladoNaTransacao = await atualizar(session);
      if (!canceladoNaTransacao) return null;
      for (const item of reservado) {
        await this.movimentarEstoque(item.tipo, item.id, item.quantidade, session);
      }
      return canceladoNaTransacao;
    }) : await atualizar();

    if (cancelado) await this.notificar(cancelado, 'cancelado', nota);
    if (!cancelado && !(await this.pedidoModel.exists({ _id: pedido._id, status: 'cancelado' }))) {
      throw new ConflictException('O pedido mudou enquanto você confirmava. Confira o status ou fale com a loja.');
    }
  }

  async atualizarPreferenciaWhatsApp(codigo: string, receberWhatsApp: boolean) {
    const resultado = await this.pedidoModel
      .updateOne(
        { codigoAcompanhamento: codigo.trim().toUpperCase() },
        { $set: { 'cliente.receberWhatsApp': receberWhatsApp } },
      )
      .exec();

    if (resultado.matchedCount === 0) {
      throw new NotFoundException('Pedido não encontrado');
    }

    return { receberWhatsApp };
  }

  // ---------- Administração ----------

  async listar(status?: string) {
    if (status && !(STATUS as readonly string[]).includes(status)) {
      throw new BadRequestException('status inválido');
    }
    const filtro = status ? { status } : {};
    return this.pedidoModel
      .find(filtro)
      .select('-chaveIdempotenciaPagamento -assinaturaTentativaPagamento -notificacoesPendentes')
      .sort({ numero: -1 })
      .limit(200)
      .lean()
      .exec();
  }

  /** Muda o status (respeitando o fluxo), registra no histórico e notifica o cliente. */
  async atualizarStatus(numero: number, novo: PedidoStatus, nota?: string) {
    const pedido = await this.pedidoModel.findOne({ numero }).exec();

    if (!pedido) {
      throw new NotFoundException('Pedido não encontrado');
    }

    const atual = pedido.status as PedidoStatus;

    const permitidos = proximosStatus(
      atual,
      (pedido.tipoEntrega ?? 'entrega') as TipoEntrega,
    );

    if (!permitidos.includes(novo)) {
      throw new ConflictException(
        `Não é possível ir de "${atual}" para "${novo}". Permitidos: ${permitidos.join(', ') || 'nenhum'}`,
      );
    }

    const atualizado = await this.pedidoModel
      .findOneAndUpdate(
        { _id: pedido._id, status: atual, chaveCancelamento: { $exists: false } },
        {
          $set: { status: novo },
          $push: {
            notificacoesPendentes: { status: novo, nota },
            historico: {
              status: novo,
              nota,
              em: new Date(),
            },
          },
        },
        { new: true },
      )
      .exec();

    if (!atualizado) {
      throw new ConflictException(
        'O pedido foi alterado por outra pessoa. Atualize e tente de novo.',
      );
    }

    await this.notificar(atualizado, novo, nota);

    return {
      numero: atualizado.numero,
      status: atualizado.status,
      proximosStatus: proximosStatus(
        novo,
        (atualizado.tipoEntrega ?? 'entrega') as TipoEntrega,
      ),
    };
  }

  async atualizarStatusPagamento(
    numero: number,
    tentativa: number,
    novoStatus: 'aprovado' | 'recusado' | 'cancelado',
    mercadoPagoOrderId: string,
  ) {
    const aprovado = novoStatus === 'aprovado';
    const nota = 'Pagamento confirmado pelo Mercado Pago.';
    const atualizado = await this.pedidoModel
      .findOneAndUpdate(
        {
          numero,
          tentativasPagamento: tentativa,
          statusPagamento: 'pendente',
          status: 'aguardando_pagamento',
          mercadoPagoOrderId,
        },
        {
          $set: {
            statusPagamento: novoStatus,
            ...(aprovado ? { status: 'recebido' } : {}),
          },
          ...(aprovado
            ? {
                $push: {
                  historico: { status: 'recebido', nota, em: new Date() },
                  notificacoesPendentes: { status: 'recebido', nota },
                },
              }
            : {}),
        },
        { new: true },
      )
      .exec();

    if (atualizado && aprovado) {
      await this.notificar(atualizado, 'recebido', nota);
    }

    return atualizado?.statusPagamento;
  }

  // Falha em notificação nunca derruba o pedido nem a mudança de status
  // (a fila reenvia depois).
  private async notificar(
    pedido: Pedido,
    status: PedidoStatus,
    nota?: string,
  ): Promise<void> {
    try {
      await this.notificacoes.enfileirar(pedido, status, nota);
      await this.pedidoModel.updateOne(
        { numero: pedido.numero },
        { $pull: { notificacoesPendentes: { status } } },
      ).exec();
      this.notificacoes.dispararAgora();
    } catch (e) {
      this.logger.error(
        `Não foi possível enfileirar notificação do pedido ${pedido.numero}: ${(e as Error).message}`,
      );
    }
  }

  async listarPedidos(limite = 100) {
    const pedidos = await this.pedidoModel.find().sort({ createdAt: -1 }).limit(limite).lean().exec();
    return { total: pedidos.length, data: pedidos };
  }

  async resumoAdministrativo() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const statusVenda = { $nin: ['cancelado', 'aguardando_pagamento'] };
    const [pedidosHoje, vendasHoje, vendasMes, totalPedidos, pedidosRecentes] = await Promise.all([
      this.pedidoModel.countDocuments({ createdAt: { $gte: hoje }, status: { $ne: 'cancelado' } }),
      this.pedidoModel.aggregate([{ $match: { createdAt: { $gte: hoje }, status: statusVenda } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      this.pedidoModel.aggregate([{ $match: { createdAt: { $gte: inicioMes }, status: statusVenda } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      this.pedidoModel.countDocuments(),
      this.pedidoModel.find().sort({ createdAt: -1 }).limit(5).lean().exec(),
    ]);
    return {
      pedidosHoje,
      vendasHoje: vendasHoje[0]?.total ?? 0,
      vendasMes: vendasMes[0]?.total ?? 0,
      totalPedidos,
      pedidosRecentes,
    };
  }

  async listarProdutosAdministrativos() {
    const [comidas, bebidas] = await Promise.all([
      this.foodModel.find().lean().exec(),
      this.drinkModel.find().lean().exec(),
    ]);
    return {
      total: comidas.length + bebidas.length,
      data: [
        ...comidas.map((p: any) => ({ id: String(p._id), tipo: 'food', nome: p.nome, estoque: p.estoque ?? null, estoqueMinimo: p.estoqueMinimo ?? 5 })),
        ...bebidas.map((p: any) => ({ id: String(p._id), tipo: 'drink', nome: p.name, estoque: p.estoque ?? null, estoqueMinimo: p.estoqueMinimo ?? 5 })),
      ],
    };
  }

  async listarEstoqueBaixo() {
    const filtro = { estoque: { $ne: null }, $expr: { $lte: ['$estoque', { $ifNull: ['$estoqueMinimo', 5] }] } };
    const [comidas, bebidas] = await Promise.all([
      this.foodModel.find(filtro).lean().exec(),
      this.drinkModel.find(filtro).lean().exec(),
    ]);
    return {
      total: comidas.length + bebidas.length,
      data: [
        ...comidas.map((p) => ({ id: String(p._id), tipo: 'food', nome: p.nome, estoque: p.estoque, estoqueMinimo: p.estoqueMinimo ?? 5 })),
        ...bebidas.map((p) => ({ id: String(p._id), tipo: 'drink', nome: p.name, estoque: p.estoque, estoqueMinimo: p.estoqueMinimo ?? 5 })),
      ],
    };
  }

  async atualizarEstoque(tipo: 'food' | 'drink', id: string, estoque: number, estoqueMinimo?: number) {
    if (!Number.isInteger(estoque) || estoque < 0) throw new BadRequestException('Estoque deve ser um número inteiro maior ou igual a zero.');
    if (estoqueMinimo !== undefined && (!Number.isInteger(estoqueMinimo) || estoqueMinimo < 0)) throw new BadRequestException('Estoque mínimo inválido.');
    const model: Model<any> = tipo === 'food' ? this.foodModel : this.drinkModel;
    const atualizado = await model.findByIdAndUpdate(id, { $set: { estoque, ...(estoqueMinimo === undefined ? {} : { estoqueMinimo }) } }, { new: true }).lean().exec();
    if (!atualizado) throw new NotFoundException('Produto não encontrado.');
    return atualizado;
  }

}
