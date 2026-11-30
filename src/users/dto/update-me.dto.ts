import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'Maria Silva' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  nome?: string;

  @ApiPropertyOptional({ example: '21999998888' })
  @IsOptional()
  @IsString()
  @MinLength(10)
  telefone?: string;

  @ApiPropertyOptional({ example: '20040-020' })
  @IsOptional()
  @IsString()
  cep?: string;

  @ApiPropertyOptional({ example: 'Av. Rio Branco' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  endereco?: string;

  @ApiPropertyOptional({ example: '100' })
  @IsOptional()
  @IsString()
  numero?: string;

  @ApiPropertyOptional({ example: 'Centro' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  bairro?: string;

  @ApiPropertyOptional({ example: 'Apto 12' })
  @IsOptional()
  @IsString()
  complemento?: string;
}
