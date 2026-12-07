import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { CadastroDto } from './dto/cadastro.dto';
import { LoginDto } from './dto/login.dto';
import { Usuario } from '../usuarios/usuario.schema';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Usuario.name)
    private readonly usuarioModel: Model<Usuario>,
    private readonly configService: ConfigService,
  ) {}

  private async derivarSenha(
    senha: string,
    salt: Buffer,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(
        senha,
        salt,
        64,
        { N: 16384, r: 8, p: 1 },
        (erro, resultado) => {
          if (erro) {
            reject(erro);
            return;
          }

          resolve(resultado);
        },
      );
    });
  }

  private async gerarHashSenha(senha: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await this.derivarSenha(senha, salt);

    return `scrypt$16384$8$1$${salt.toString('hex')}$${hash.toString('hex')}`;
  }

  private async verificarSenha(
    senha: string,
    hashArmazenado: string,
  ): Promise<boolean> {
    const partes = hashArmazenado.split('$');

    if (
      partes.length !== 6 ||
      partes[0] !== 'scrypt' ||
      partes[1] !== '16384' ||
      partes[2] !== '8' ||
      partes[3] !== '1' ||
      !/^[a-f0-9]{32}$/i.test(partes[4]) ||
      !/^[a-f0-9]{128}$/i.test(partes[5])
    ) {
      return false;
    }

    const salt = Buffer.from(partes[4], 'hex');
    const hashOriginal = Buffer.from(partes[5], 'hex');
    const hashCalculado = await this.derivarSenha(senha, salt);

    return timingSafeEqual(hashOriginal, hashCalculado);
  }

  private gerarToken(usuarioId: string, email: string): string {
    const segredo = this.configService.get<string>('JWT_SECRET');

    if (!segredo || segredo.length < 32) {
      throw new Error('JWT_SECRET ausente ou muito curto no arquivo .env.');
    }

    const agora = Math.floor(Date.now() / 1000);

    const cabecalho = {
      alg: 'HS256',
      typ: 'JWT',
    };

    const payload = {
      sub: usuarioId,
      email,
      iat: agora,
      exp: agora + 60 * 60 * 24,
    };

    const base64url = (valor: object): string =>
      Buffer.from(JSON.stringify(valor)).toString('base64url');

    const dados = `${base64url(cabecalho)}.${base64url(payload)}`;

    const assinatura = createHmac('sha256', segredo)
      .update(dados)
      .digest('base64url');

    return `${dados}.${assinatura}`;
  }

  private respostaAutenticada(usuario: Usuario & { _id: unknown }) {
    const id = String(usuario._id);
    const token = this.gerarToken(id, usuario.email);

    return {
      accessToken: token,
      user: {
        id,
        nome: usuario.nome,
        email: usuario.email,
        dataNascimento: usuario.dataNascimento,
        telefone: usuario.telefone,
        endereco: usuario.endereco,
      },
    };
  }

  async cadastrar(dto: CadastroDto) {
    const email = dto.email.trim().toLowerCase();

    const existente = await this.usuarioModel.exists({ email });

    if (existente) {
      throw new ConflictException('Este e-mail já está cadastrado.');
    }

    const senhaHash = await this.gerarHashSenha(dto.senha);

    try {
      const usuario = await this.usuarioModel.create({
        nome: dto.nome.trim(),
        dataNascimento: new Date(dto.dataNascimento),
        email,
        senha: senhaHash,
        telefone: dto.telefone,
        endereco: {
          ...dto.endereco,
          complemento: dto.endereco.complemento ?? '',
          estado: dto.endereco.estado.toUpperCase(),
        },
        formaPagamento: [],
      });

      return this.respostaAutenticada(usuario);
    } catch (erro: unknown) {
      if (
        typeof erro === 'object' &&
        erro !== null &&
        'code' in erro &&
        erro.code === 11000
      ) {
        throw new ConflictException('Este e-mail já está cadastrado.');
      }

      throw erro;
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const usuario = await this.usuarioModel
      .findOne({ email })
      .select('+senha')
      .exec();

    if (!usuario || !(await this.verificarSenha(dto.senha, usuario.senha))) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    return this.respostaAutenticada(usuario);
  }
}
