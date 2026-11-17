import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { MenuItemDto } from '../menu/dto/menu-item.dto';
import { MenuQueryDto } from '../menu/dto/menu-query.dto';
import { Produto } from './produto.schema';

const CATEGORIAS = ['salgados', 'doces', 'bebidas'] as const;

@Injectable()
export class ProdutosService {
  constructor(
    @InjectModel(Produto.name)
    private readonly produtoModel: Model<Produto>,
  ) {}

  async findAll(query: MenuQueryDto = {}): Promise<MenuItemDto[]> {
    if (query.categoria && !CATEGORIAS.some((item) => item === query.categoria)) {
      throw new BadRequestException('Categoria de menu inválida.');
    }

    const searchTerm = query.busca?.trim();
    const searchExpression = searchTerm
      ? new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      : undefined;
    const filter = {
      ...(query.categoria ? { categoria: query.categoria } : {}),
      ...(searchExpression
        ? { $or: [{ nome: searchExpression }, { descricao: searchExpression }] }
        : {}),
    };

    const produtos = await this.produtoModel
      .find(filter)
      .sort({ categoria: 1, nome: 1 })
      .lean()
      .exec();

    return produtos.map((produto) => this.toMenuItem(produto));
  }

  async findOne(id: string): Promise<MenuItemDto> {
    const produto = await this.produtoModel.findOne({ id }).lean().exec();

    if (!produto) {
      throw new NotFoundException(`Produto com id "${id}" não encontrado.`);
    }

    return this.toMenuItem(produto);
  }

  private toMenuItem(produto: Produto): MenuItemDto {
    return {
      id: produto.id,
      categoria: produto.categoria,
      nome: produto.nome,
      descricao: produto.descricao,
      preco: produto.preco,
      estoque: produto.estoque,
      disponivel: produto.disponivel,
      ...(produto.precoAntigo ? { precoAntigo: produto.precoAntigo } : {}),
      imagem: produto.imagem,
      ...(produto.tipo ? { tipo: produto.tipo } : {}),
    };
  }
}
