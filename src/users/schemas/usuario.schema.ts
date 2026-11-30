import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'usuarios' })
export class Usuario {
  @Prop({ required: true, trim: true })
  nome: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  // select: false -> o hash nunca vem nas consultas, a não ser que peçamos
  @Prop({ required: true, select: false })
  senhaHash: string;

  @Prop({ trim: true })
  telefone?: string;

  @Prop()
  cep?: string;

  @Prop()
  endereco?: string;

  @Prop()
  numero?: string;

  @Prop()
  bairro?: string;

  @Prop()
  complemento?: string;

  // O cadastro público sempre cria 'user'. 'admin' é definido direto no banco.
  @Prop({ default: 'user', enum: ['user', 'admin'] })
  role: string;
}

export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

UsuarioSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    const { _id, senhaHash, ...result } = ret;
    return Object.assign(result, { id: String(_id) });
  },
});
