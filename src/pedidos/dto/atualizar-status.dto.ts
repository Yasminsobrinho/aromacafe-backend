import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUS } from '../pedido-status.js';

export class AtualizarStatusDto {
  @ApiProperty({ enum: STATUS })
  @IsIn([...STATUS])
  status: (typeof STATUS)[number];

  @ApiPropertyOptional({ example: 'Cliente desistiu' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nota?: string;
}