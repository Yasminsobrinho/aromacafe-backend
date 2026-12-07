import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class EnderecoCadastroDto {
  @ApiProperty({ example: '23000-000' })
  @IsString()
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

  @ApiProperty({ example: 'Casa 2' })
  @IsString()
  @MaxLength(100)
  complemento!: string;

  @ApiProperty({ example: 'Centro' })
  @IsString()
  @IsNotEmpty()
  bairro!: string;

  @ApiProperty({ example: 'Rio de Janeiro' })
  @IsString()
  @IsNotEmpty()
  cidade!: string;

  @ApiProperty({ example: 'RJ' })
  @IsString()
  @Matches(/^[A-Za-z]{2}$/)
  estado!: string;
}

export class CadastroDto {
  @ApiProperty({ example: 'Felipe Santana' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  nome!: string;

  @ApiProperty({ example: '2005-08-15' })
  @IsDateString()
  dataNascimento!: string;

  @ApiProperty({ example: 'usuario@email.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'SenhaSegura123' })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  senha!: string;

  @ApiProperty({ example: '21987654321' })
  @IsString()
  @Matches(/^\d{10,11}$/)
  telefone!: string;

  @ApiProperty({ type: EnderecoCadastroDto })
  @ValidateNested()
  @Type(() => EnderecoCadastroDto)
  endereco!: EnderecoCadastroDto;
}
