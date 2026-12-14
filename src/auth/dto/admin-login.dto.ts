import { IsIn, IsString, MinLength } from 'class-validator';

export class AdminLoginDto {
  @IsIn(['Emilly', 'Sara', 'Fernanda', 'Yohanne', 'Thays', 'Yasmin', 'Felipe'])
  nome: string;

  @IsString()
  @MinLength(1)
  senha: string;
}
