import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class Endereco {
  @Prop({ required: true, trim: true })
  cep!: string;

  @Prop({ required: true, trim: true })
  rua!: string;

  @Prop({ required: true, trim: true })
  numero!: string;

  @Prop({ required: true, trim: true, default: '' })
  complemento!: string;

  @Prop({ required: true, trim: true })
  bairro!: string;

  @Prop({ required: true, trim: true })
  cidade!: string;

  @Prop({ required: true, trim: true, uppercase: true, minlength: 2, maxlength: 2 })
  estado!: string;
}

export const EnderecoSchema = SchemaFactory.createForClass(Endereco);

@Schema()
export class FormaPagamento {
  @Prop({ required: true, trim: true })
  tipo!: string;

  @Prop({ required: true, trim: true })
  bandeira!: string;

  @Prop({ required: true, match: /^\d{4}$/ })
  ultimos4!: string;

  @Prop({ required: true, trim: true })
  token!: string;

  @Prop({ required: true, default: false })
  padrao!: boolean;
}

export const FormaPagamentoSchema = SchemaFactory.createForClass(FormaPagamento);

@Schema({ collection: 'usuarios', timestamps: true, versionKey: false })
export class Usuario {
  @Prop({ required: true, trim: true })
  nome!: string;

  @Prop({ required: true, type: Date })
  dataNascimento!: Date;

  @Prop({
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  })
  email!: string;

  @Prop({ required: true, select: false })
  senha!: string;

  @Prop({ required: true, match: /^\d{10,11}$/ })
  telefone!: string;

  @Prop({ required: true, type: EnderecoSchema })
  endereco!: Endereco;

  @Prop({ type: [FormaPagamentoSchema], default: [] })
  formaPagamento!: FormaPagamento[];
}

export const UsuarioSchema = SchemaFactory.createForClass(Usuario);
