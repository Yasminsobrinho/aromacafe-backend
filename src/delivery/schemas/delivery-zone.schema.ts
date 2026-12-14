import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class DeliveryZone {
  @Prop({ required: true, trim: true })
  nome: string;

  /** Bairros atendidos, ex.: ["Copacabana", "Leme"] */
  @Prop({ type: [String], default: [] })
  bairros: string[];

  /** Faixas de CEP (8 dígitos), ex.: [["22010000", "22081999"]] */
  @Prop({ type: [[String]], default: [] })
  faixasCep: string[][];

  @Prop({ required: true, min: 0 })
  taxa: number;

  @Prop({ default: 0, min: 0 })
  pedidoMinimo: number;

  /** null = nunca tem frete grátis */
  @Prop({ type: Number, default: null, min: 0 })
  freteGratisAcima: number | null;

  @Prop({ default: 40, min: 5 })
  previsaoMin: number;

  @Prop({ default: true })
  ativo: boolean;
}

export type DeliveryZoneDocument = HydratedDocument<DeliveryZone>;
export const DeliveryZoneSchema = SchemaFactory.createForClass(DeliveryZone);