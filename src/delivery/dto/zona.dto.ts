import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class CreateZonaDto {
  @ApiProperty({ example: 'Copacabana e Leme' })
  @IsString()
  @MinLength(2)
  nome: string;

  @ApiPropertyOptional({ type: [String], example: ['Copacabana', 'Leme'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  bairros?: string[];

  @ApiPropertyOptional({
    description: 'Faixas de CEP com 8 dígitos: [["22010000","22081999"]]',
    example: [['22010000', '22081999']],
  })
  @IsOptional()
  @IsArray()
  faixasCep?: string[][];

  @ApiProperty({ example: 6, description: 'Taxa de entrega em reais' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  taxa: number;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pedidoMinimo?: number;

  @ApiPropertyOptional({
    example: 120,
    nullable: true,
    description: 'Subtotal a partir do qual o frete é grátis (null = nunca)',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  freteGratisAcima?: number | null;

  @ApiPropertyOptional({ example: 35, description: 'Previsão em minutos' })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(240)
  previsaoMin?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}

export class UpdateZonaDto extends PartialType(CreateZonaDto) {}