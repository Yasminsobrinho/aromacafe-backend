import { ApiProperty } from '@nestjs/swagger';

class UsuarioResumoDto {
  @ApiProperty({ example: '664f1c2e8a1b2c3d4e5f6a7b' })
  id: string;

  @ApiProperty({ example: 'Maria Silva' })
  nome: string;

  @ApiProperty({ example: 'maria@email.com' })
  email: string;

  @ApiProperty({ example: 'user', enum: ['user', 'admin'] })
  role: string;
}

export class AuthResponseDto {
  @ApiProperty({ description: 'JWT para o header Authorization: Bearer <token>' })
  token: string;

  @ApiProperty({ type: UsuarioResumoDto })
  usuario: UsuarioResumoDto;
}
