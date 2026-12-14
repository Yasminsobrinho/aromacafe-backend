import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class ItemPedidoDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  produtoId: string;

  @ApiProperty({ enum: ['food', 'drink'] })
  @IsIn(['food', 'drink'])
  tipo: 'food' | 'drink';

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  quantidade: number;
}

// Endereço só é exigido quando o pedido é para entrega.
const exigeEndereco = (o: CreatePedidoDto): boolean => o.tipoEntrega !== 'retirada';

export class CreatePedidoDto {
  @ApiProperty({ example: 'Maria Silva' })
  @IsString()
  @MinLength(3)
  nome: string;

  @ApiProperty({ example: 'maria@email.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '21999998888' })
  @IsString()
  @MinLength(10)
  telefone: string;

  @ApiPropertyOptional({ description: 'Aceita avisos deste pedido por WhatsApp' })
  @IsOptional()
  @IsBoolean()
  receberWhatsApp?: boolean;

  @ApiPropertyOptional({
    enum: ['entrega', 'retirada'],
    default: 'entrega',
    description: 'Se omitido, o pedido é de entrega (comportamento anterior).',
  })
  @IsOptional()
  @IsIn(['entrega', 'retirada'])
  tipoEntrega?: 'entrega' | 'retirada';

  @ApiPropertyOptional({ example: '20040-020' })
  @ValidateIf((o: CreatePedidoDto) => exigeEndereco(o) || o.cep !== undefined)
  @Matches(/^\d{5}-?\d{3}$/, { message: 'Informe um CEP válido de 8 dígitos.' })
  cep?: string;

  @ApiPropertyOptional({ example: 'Av. Rio Branco', description: 'Obrigatório na entrega' })
  @ValidateIf(exigeEndereco)
  @IsString()
  @MinLength(3)
  endereco?: string;

  @ApiPropertyOptional({ example: '100', description: 'Obrigatório na entrega' })
  @ValidateIf(exigeEndereco)
  @IsString()
  @IsNotEmpty()
  numero?: string;

  @ApiPropertyOptional({ example: 'Centro', description: 'Obrigatório na entrega' })
  @ValidateIf(exigeEndereco)
  @IsString()
  @MinLength(3)
  bairro?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  complemento?: string;

  @ApiProperty({ enum: ['Cartão', 'Dinheiro', 'Pix'] })
  @IsEnum(['Cartão', 'Dinheiro', 'Pix'])
  formaPagamento: string;

  @ApiPropertyOptional({ enum: ['credito', 'debito'] })
  @IsOptional()
  @IsIn(['credito', 'debito'])
  tipoCartao?: string;

  @ApiPropertyOptional({
    description: 'Valor com que o cliente vai pagar, para troco',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorTroco?: number;

  @ApiPropertyOptional({ example: 'AROMA10', description: 'Código do cupom (o valor é calculado no servidor)' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  cupom?: string;

  @ApiProperty({ type: [ItemPedidoDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  itens: ItemPedidoDto[];
}
