import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export const CATEGORIAS = ['salgados', 'doces', 'quente', 'gelada'] as const;

export class CreateProdutoDto {
  // salgados e doces vão para as comidas; quente e gelada vão para as bebidas
  @IsIn(CATEGORIAS)
  categoria: (typeof CATEGORIAS)[number];

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  nome: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  descricao: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  preco: number;

  @IsString()
  @IsNotEmpty()
  imagem: string;

  // só vale para comidas, ex.: '16,99'
  @IsOptional()
  @IsString()
  precoAntigo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  estoque?: number;

  @IsOptional()
  @IsBoolean()
  disponivel?: boolean;
}