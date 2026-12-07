import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Usuario } from './schemas/usuario.schema.js';
import { UpdateMeDto } from './dto/update-me.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(Usuario.name)
    private readonly usuarioModel: Model<Usuario>,
  ) {}

  async create(dados: {
    nome: string;
    email: string;
    senhaHash: string;
    telefone?: string;
    dataNascimento?: string;
    cep?: string;
    endereco?: string;
    numero?: string;
    bairro?: string;
    complemento?: string;
    cidade?: string;
    estado?: string;
  }) {
    try {
      return await this.usuarioModel.create(dados);
    } catch (erro) {
      if (
        typeof erro === 'object' &&
        erro !== null &&
        'code' in erro &&
        erro.code === 11000
      ) {
        throw new ConflictException('Já existe uma conta com este e-mail.');
      }
      throw erro;
    }
  }

  findByEmailWithPassword(email: string) {
    return this.usuarioModel.findOne({ email }).select('+senhaHash').exec();
  }

  async findById(id: string) {
    const usuario = await this.usuarioModel.findById(id).exec();
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    return usuario;
  }

  async updateMe(id: string, dto: UpdateMeDto) {
    const campos = Object.fromEntries(
      Object.entries(dto).filter(([, valor]) => valor !== undefined),
    );

    const usuario = await this.usuarioModel
      .findByIdAndUpdate(id, { $set: campos }, { new: true, runValidators: true })
      .exec();

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    return usuario;
  }
}
