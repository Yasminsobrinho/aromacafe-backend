import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

const normalizarEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class EnderecoCadastroDto {
  @ApiProperty({ example: '23000-000' })
  @IsString()
  @Matches(/^\d{5}-?\d{3}$/)
  cep: string;

  @ApiProperty({ example: 'Rua das Flores' })
  @IsString()
  @IsNotEmpty()
  rua: string;

  @ApiProperty({ example: '100' })
  @IsString()
  @IsNotEmpty()
  numero: string;

  @ApiProperty({ example: 'Casa 2', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  complemento?: string;

  @ApiProperty({ example: 'Centro' })
  @IsString()
  @IsNotEmpty()
  bairro: string;

  @ApiProperty({ example: 'Rio de Janeiro' })
  @IsString()
  @IsNotEmpty()
  cidade: string;

  @ApiProperty({ example: 'RJ' })
  @IsString()
  @Matches(/^[A-Za-z]{2}$/)
  estado: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Maria Silva', minLength: 3, maxLength: 100 })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  nome: string;

  @ApiProperty({ example: '2005-08-15', required: false })
  @IsOptional()
  @IsDateString()
  dataNascimento?: string;

  @ApiProperty({ example: 'maria@email.com' })
  @Transform(normalizarEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: 'minhasenha123', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(72)
  senha: string;

  @ApiProperty({ example: '21999998888', required: false })
  @IsOptional()
  @IsString()
  @MinLength(10)
  telefone?: string;

  @ApiProperty({ type: EnderecoCadastroDto, required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => EnderecoCadastroDto)
  endereco?: EnderecoCadastroDto;
}
