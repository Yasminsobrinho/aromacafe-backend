import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { STATUS } from '../pedido-status.js';

export interface HistoricoPedido {
  status: string;
  nota?: string;
  em: Date;
}

@Schema({ timestamps: true })
export class Pedido {
  @Prop({ required: true, unique: true })
  numero: number;

  @Prop({ type: Object, required: true })
  cliente: {
    nome: string;
    email: string;
    telefone: string;
    receberWhatsApp?: boolean;
    cep?: string;
    endereco?: string; // opcional: não existe na retirada
    numero?: string;
    bairro?: string;
    complemento?: string;
  };

  @Prop({
    type: [
      {
        produtoId: String,
        tipo: String,
        nome: String,
        preco: Number,
        quantidade: Number,
      },
    ],
    required: true,
  })
  itens: {
    produtoId: string;
    tipo: string;
    nome: string;
    preco: number;
    quantidade: number;
  }[];

  @Prop({ required: true })
  formaPagamento: string;

  @Prop({
    required: true,
    enum: ['pendente', 'aprovado', 'recusado', 'cancelado', 'estornado'],
    default: 'pendente',
  })
  statusPagamento: string;

  @Prop({ unique: true, sparse: true })
  mercadoPagoOrderId?: string;

  @Prop()
  mercadoPagoPaymentId?: string;

  // CONTROLE DAS TENTATIVAS DE PAGAMENTO
  @Prop({ default: 0, min: 0 })
  tentativasPagamento: number;

  @Prop()
  chaveIdempotenciaPagamento?: string;

  @Prop()
  assinaturaTentativaPagamento?: string;

  @Prop()
  tentativaPagamentoEm?: Date;

  @Prop()
  tipoCartao?: string;

  @Prop()
  valorTroco?: number;

  @Prop({ required: true })
  subtotal: number;

  @Prop({ default: 0 })
  desconto: number;

  /** subtotal - desconto + taxaEntrega */
  @Prop({ required: true })
  total: number;

  @Prop({
    default: 'recebido',
    enum: [...STATUS],
  })
  status: string;

  @Prop({ type: Number, default: 0 })
  estoque: number;

  @Prop({ type: [{ _id: false, tipo: String, id: String, quantidade: Number }], default: undefined, select: false })
  estoqueReservado?: { tipo: 'food' | 'drink'; id: string; quantidade: number }[];

  // ---- Entrega e acompanhamento (campos novos; pedidos antigos continuam válidos) ----

  @Prop({ default: 'entrega', enum: ['entrega', 'retirada'] })
  tipoEntrega: string;

  @Prop()
  zonaEntrega?: string;

  @Prop({ default: 0 })
  taxaEntrega: number;

  @Prop()
  previsaoMinutos?: number;

  /** Código que o cliente usa para acompanhar, ex.: AC-7K2M9Q */
  @Prop({ unique: true, sparse: true })
  codigoAcompanhamento?: string;

  @Prop({ select: false })
  chaveResumoHash?: string;

  @Prop({ select: false })
  chaveCancelamento?: string;

  @Prop({
    type: [{ status: String, nota: String, em: Date }],
    default: [],
  })
  historico: HistoricoPedido[];

  @Prop({ type: [{ status: String, nota: String }], default: [] })
  notificacoesPendentes: { status: string; nota?: string }[];

  // preenchidos automaticamente por { timestamps: true }
  createdAt?: Date;
  updatedAt?: Date;
}

export type PedidoDocument = HydratedDocument<Pedido>;
export const PedidoSchema = SchemaFactory.createForClass(Pedido);
