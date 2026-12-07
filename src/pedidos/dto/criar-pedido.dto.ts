
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class ItemPedidoDto {
  @ApiProperty({
    example: 'espresso',
    description: 'ID público do produto cadastrado no catálogo',
  })
  @IsString()
  @IsNotEmpty()
  produtoId!: string;

  @ApiProperty({
    example: 2,
    minimum: 1,
    description: 'Quantidade desejada',
  })
  @IsInt()
  @Min(1)
  quantidade!: number;
}

export class FormaPagamentoPedidoDto {
  @ApiProperty({
    example: 'pix',
    enum: ['pix', 'boleto', 'cartao_credito', 'cartao_debito'],
  })
  @IsString()
  @IsIn(['pix', 'boleto', 'cartao_credito', 'cartao_debito'])
  tipo!: string;

  @ApiPropertyOptional({ example: 'Visa' })
  @IsOptional()
  @IsString()
  bandeira?: string;

  @ApiPropertyOptional({ example: '1234' })
  @IsOptional()
  @Matches(/^\d{4}$/)
  ultimos4?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  parcelas?: number;
}

export class EnderecoEntregaDto {
  @ApiProperty({ example: '23000-000' })
  @Matches(/^\d{5}-?\d{3}$/)
  cep!: string;

  @ApiProperty({ example: 'Rua das Flores' })
  @IsString()
  @IsNotEmpty()
  rua!: string;

  @ApiProperty({ example: '100' })
  @IsString()
  @IsNotEmpty()
  numero!: string;

  @ApiPropertyOptional({ example: 'Casa 2' })
  @IsOptional()
  @IsString()
  complemento?: string;

  @ApiProperty({ example: 'Centro' })
  @IsString()
  @IsNotEmpty()
  bairro!: string;

  @ApiProperty({ example: 'Rio de Janeiro' })
  @IsString()
  @IsNotEmpty()
  cidade!: string;

  @ApiProperty({ example: 'RJ' })
  @Matches(/^[A-Za-z]{2}$/)
  estado!: string;
}

export class CriarPedidoDto {
  @ApiProperty({
    type: [ItemPedidoDto],
    description: 'Produtos e quantidades do carrinho',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  itens!: ItemPedidoDto[];

  @ApiProperty({ type: FormaPagamentoPedidoDto })
  @ValidateNested()
  @Type(() => FormaPagamentoPedidoDto)
  formaPagamento!: FormaPagamentoPedidoDto;

  @ApiProperty({ type: EnderecoEntregaDto })
  @ValidateNested()
  @Type(() => EnderecoEntregaDto)
  enderecoEntrega!: EnderecoEntregaDto;
}
