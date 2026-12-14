import {
  IsInt,
  IsIn,
  IsOptional,
  IsString,
  Min,
  Matches,
  Max,
} from 'class-validator';

export class CreatePaymentDto {
  @IsInt()
  @Min(1)
  numeroPedido: number;

  @IsString()
  @Matches(/^AC-(?:[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}|[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{12})$/, {
    message: 'Código de acompanhamento inválido.',
  })
  codigoAcompanhamento: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  tentativaAnterior?: number;

  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9_-]{20,128}$/i)
  token?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-z][a-z0-9_]{0,39}$/i)
  paymentMethodId?: string;

  @IsOptional()
  @IsIn(['credit_card', 'debit_card'])
  paymentTypeId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(36)
  installments?: number;
}
