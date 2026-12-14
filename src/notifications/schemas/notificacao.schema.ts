import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export const CANAIS = ['whatsapp', 'email'] as const;
export type Canal = (typeof CANAIS)[number];

export const STATUS_NOTIFICACAO = ['pendente', 'enviada', 'falhou'] as const;
export type StatusNotificacao = (typeof STATUS_NOTIFICACAO)[number];

@Schema({ timestamps: true, collection: 'notificacoes' })
export class Notificacao {
  @Prop({ required: true, index: true })
  pedidoNumero: number;

  @Prop({ required: true, enum: CANAIS })
  canal: string;

  @Prop({ required: true })
  destinatario: string;

  /** status do pedido que gerou a mensagem (ou "novo_pedido_loja") */
  @Prop({ required: true })
  evento: string;

  @Prop()
  enfileiramentoUnico?: boolean;

  @Prop()
  whatsappAutorizado?: boolean;

  @Prop()
  codigoAcompanhamento?: string;

  @Prop()
  assunto?: string;

  @Prop({ required: true })
  mensagem: string;

  @Prop({ default: 'pendente', enum: STATUS_NOTIFICACAO, index: true })
  status: string;

  @Prop({ default: 0 })
  tentativas: number;

  @Prop()
  erro?: string;

  @Prop({ type: Date, default: () => new Date() })
  proximaTentativaEm: Date;

  @Prop()
  enviadaEm?: Date;

  createdAt?: Date;
}

export type NotificacaoDocument = HydratedDocument<Notificacao>;
export const NotificacaoSchema = SchemaFactory.createForClass(Notificacao);
NotificacaoSchema.index(
  { pedidoNumero: 1, evento: 1, canal: 1 },
  { unique: true, partialFilterExpression: { enfileiramentoUnico: true } },
);
