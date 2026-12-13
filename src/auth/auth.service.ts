import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { UsersService } from '../users/users.service.js';
import type { UsuarioDocument } from '../users/schemas/usuario.schema.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './auth.types.js';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const senhaHash = await hash(dto.senha, SALT_ROUNDS);

    const usuario = await this.usersService.create({
      nome: dto.nome,
      email: dto.email,
      senhaHash,
      telefone: dto.telefone,
      dataNascimento: dto.dataNascimento,
      cep: dto.endereco?.cep,
      endereco: dto.endereco?.rua,
      numero: dto.endereco?.numero,
      bairro: dto.endereco?.bairro,
      complemento: dto.endereco?.complemento,
      cidade: dto.endereco?.cidade,
      estado: dto.endereco?.estado,
    });

    return this.gerarResposta(usuario);
  }

  async loginEquipe(nome: string, senha: string) {
    const equipe = ['Emilly', 'Sara', 'Fernanda', 'Yohanne', 'Thays', 'Yasmin', 'Felipe'];
    const senhaEquipe = this.config.get<string>('ADMIN_TEAM_PASSWORD');
    if (!equipe.includes(nome) || !senhaEquipe || senha !== senhaEquipe) {
      throw new UnauthorizedException('Nome ou senha administrativa inválidos.');
    }
    const email = `${nome.toLowerCase()}@equipe.aromacafe.local`;
    const payload: JwtPayload = { sub: `equipe:${nome.toLowerCase()}`, email, role: 'admin' };
    return {
      token: await this.jwtService.signAsync(payload),
      usuario: { id: payload.sub, nome, email, role: 'admin' },
    };
  }

  async login(dto: LoginDto) {
    const usuario = await this.usersService.findByEmailWithPassword(dto.email);
    const senhaOk = usuario ? await compare(dto.senha, usuario.senhaHash) : false;

    if (!usuario || !senhaOk) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    return this.gerarResposta(usuario);
  }

  private async gerarResposta(usuario: UsuarioDocument) {
    const payload: JwtPayload = {
      sub: String(usuario._id),
      email: usuario.email,
      role: usuario.role,
    };

    return {
      token: await this.jwtService.signAsync(payload),
      usuario: {
        id: payload.sub,
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role,
      },
    };
  }
}
