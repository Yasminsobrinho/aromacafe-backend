import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { Endereco, EnderecoSchema } from '../usuarios/usuario.schema';

@Schema({ _id: false })
export class FormaPagamentoCompra {
  @Prop({ required: true, trim: true })
  tipo!: string;

  @Prop({ trim: true })
  bandeira?: string;

  @Prop({ match: /^\d{4}$/ })
  ultimos4?: string;

  @Prop({ required: true, min: 1, default: 1 })
  parcelas!: number;
}

export const FormaPagamentoCompraSchema =
  SchemaFactory.createForClass(FormaPagamentoCompra);

@Schema({ _id: false })
export class ItemCompra {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Produto',
    required: true,
  })
  produtoId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  nome!: string;

  @Prop({ required: true, min: 1 })
  quantidade!: number;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  precoUnitario!: Types.Decimal128;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  subtotal!: Types.Decimal128;
}

export const ItemCompraSchema = SchemaFactory.createForClass(ItemCompra);

@Schema({ collection: 'historicoCompras', timestamps: true, versionKey: false })
export class HistoricoCompra {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Usuario',
    required: true,
  })
  clienteId!: Types.ObjectId;

  @Prop({ type: Date, required: true })
  dataCompra!: Date;

  @Prop({
    required: true,
    enum: ['pendente', 'pago', 'preparando', 'enviado', 'entregue', 'cancelado'],
  })
  status!: string;

  @Prop({ type: FormaPagamentoCompraSchema, required: true })
  formaPagamento!: FormaPagamentoCompra;

  @Prop({ type: EnderecoSchema, required: true })
  enderecoEntrega!: Endereco;

  @Prop({ type: [ItemCompraSchema], required: true, minlength: 1 })
  itens!: ItemCompra[];

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  frete!: Types.Decimal128;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  desconto!: Types.Decimal128;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  valorTotal!: Types.Decimal128;
}

export const HistoricoCompraSchema =
  SchemaFactory.createForClass(HistoricoCompra);
HistoricoCompraSchema.index({ clienteId: 1, dataCompra: -1 });
