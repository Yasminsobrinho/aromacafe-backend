import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const normalizarEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @ApiProperty({ example: 'Maria Silva', minLength: 3 })
  @IsString()
  @MinLength(3)
  nome: string;

  @ApiProperty({ example: 'maria@email.com' })
  @Transform(normalizarEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'minhasenha123', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(72) // limite do bcrypt
  senha: string;

  @ApiProperty({ example: '21999998888', required: false, minLength: 10 })
  @IsOptional()
  @IsString()
  @MinLength(10)
  telefone?: string;
}
