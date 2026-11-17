import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export type CategoriaProduto = 'salgados' | 'doces' | 'bebidas';

@Schema({ collection: 'produtos', timestamps: true, versionKey: false })
export class Produto {
  @Prop({ required: true, unique: true, index: true })
  id!: string;

  @Prop({ required: true, enum: ['salgados', 'doces', 'bebidas'], index: true })
  categoria!: CategoriaProduto;

  @Prop({ required: true, trim: true })
  nome!: string;

  @Prop({ required: true, trim: true })
  descricao!: string;

  @Prop({ required: true, min: 0 })
  preco!: number;

  @Prop({ required: true, min: 0, default: 0 })
  estoque!: number;

  @Prop({ required: true, default: true, index: true })
  disponivel!: boolean;

  @Prop()
  precoAntigo?: string;

  @Prop({ required: true, trim: true })
  imagem!: string;

  @Prop({ enum: ['hot', 'cold'] })
  tipo?: 'hot' | 'cold';
}

export const ProdutoSchema = SchemaFactory.createForClass(Produto);
