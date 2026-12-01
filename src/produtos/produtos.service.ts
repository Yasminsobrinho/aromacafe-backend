import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { Drink, type DrinkDocument } from '../drinks/schemas/drink.schema.js';
import { Food, type FoodDocument } from '../foods/schemas/food.schema.js';
import { CreateProdutoDto } from './dto/create-produto.dto.js';
import { UpdateProdutoDto } from './dto/update-produto.dto.js';

type Achado =
  | { tipo: 'food'; doc: FoodDocument }
  | { tipo: 'drink'; doc: DrinkDocument };

function semUndefined(obj: object) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, valor]) => valor !== undefined),
  );
}

@Injectable()
export class ProdutosService {
  constructor(
    @InjectModel(Food.name) private readonly foodModel: Model<Food>,
    @InjectModel(Drink.name) private readonly drinkModel: Model<Drink>,
  ) {}

  async create(dto: CreateProdutoDto) {
    const ehBebida = dto.categoria === 'quente' || dto.categoria === 'gelada';
    const estoque = dto.estoque ?? 0;
    const disponivel = this.resolverDisponibilidade(estoque, dto.disponivel);

    if (ehBebida) {
      if (dto.precoAntigo) {
        throw new BadRequestException('precoAntigo só vale para comidas.');
      }
      await this.garantirNomeLivre(this.drinkModel, 'name', dto.nome);
      const criada = await this.drinkModel.create({
        name: dto.nome,
        type: dto.categoria === 'quente' ? 'hot' : 'cold',
        price: dto.preco,
        description: dto.descricao,
        image: dto.imagem,
        estoque,
        disponivel,
      });
      return this.deBebida(criada);
    }

    await this.garantirNomeLivre(this.foodModel, 'nome', dto.nome);
    const criada = await this.foodModel.create({
      categoria: dto.categoria,
      nome: dto.nome,
      descricao: dto.descricao,
      preco: dto.preco,
      precoAntigo: dto.precoAntigo ?? '',
      imagem: dto.imagem,
      estoque,
      disponivel,
    });
    return this.deComida(criada);
  }

  async update(id: string, dto: UpdateProdutoDto) {
    const achado = await this.achar(id);

    // Só mexe em estoque/disponibilidade se o admin enviou algum dos dois
    let estoqueEDisponibilidade = {};
    if (dto.estoque !== undefined || dto.disponivel !== undefined) {
      const estoque = dto.estoque ?? achado.doc.estoque;
      estoqueEDisponibilidade = {
        estoque,
        disponivel: this.resolverDisponibilidade(
          estoque,
          dto.disponivel,
          achado.doc.disponivel,
        ),
      };
    }

    if (achado.tipo === 'food') {
      if (dto.nome) {
        await this.garantirNomeLivre(this.foodModel, 'nome', dto.nome, id);
      }
      const atualizada = await this.foodModel
        .findByIdAndUpdate(
          id,
          {
            $set: semUndefined({
              nome: dto.nome,
              descricao: dto.descricao,
              preco: dto.preco,
              imagem: dto.imagem,
              precoAntigo: dto.precoAntigo,
              ...estoqueEDisponibilidade,
            }),
          },
          { new: true },
        )
        .exec();
      if (!atualizada) throw new NotFoundException('Produto não encontrado.');
      return this.deComida(atualizada);
    }

    if (dto.precoAntigo !== undefined) {
      throw new BadRequestException('precoAntigo só vale para comidas.');
    }
    if (dto.nome) {
      await this.garantirNomeLivre(this.drinkModel, 'name', dto.nome, id);
    }
    const atualizada = await this.drinkModel
      .findByIdAndUpdate(
        id,
        {
          $set: semUndefined({
            name: dto.nome,
            description: dto.descricao,
            price: dto.preco,
            image: dto.imagem,
            ...estoqueEDisponibilidade,
          }),
        },
        { new: true },
      )
      .exec();
    if (!atualizada) throw new NotFoundException('Produto não encontrado.');
    return this.deBebida(atualizada);
  }

  async remove(id: string) {
    const achado = await this.achar(id);
    if (achado.tipo === 'food') {
      await this.foodModel.findByIdAndDelete(id).exec();
    } else {
      await this.drinkModel.findByIdAndDelete(id).exec();
    }
  }

  // Procura o id nas comidas e, se não achar, nas bebidas
  private async achar(id: string): Promise<Achado> {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Id inválido.');
    }
    const comida = await this.foodModel.findById(id).exec();
    if (comida) return { tipo: 'food', doc: comida };

    const bebida = await this.drinkModel.findById(id).exec();
    if (bebida) return { tipo: 'drink', doc: bebida };

    throw new NotFoundException('Produto não encontrado.');
  }

  // Estoque 0 deixa o produto indisponível; não dá para marcar
  // como disponível um produto sem estoque.
  private resolverDisponibilidade(
    estoque: number,
    pedido?: boolean,
    atual = true,
  ) {
    if (estoque === 0) {
      if (pedido === true) {
        throw new BadRequestException(
          'Produto sem estoque não pode ficar disponível.',
        );
      }
      return false;
    }
    return pedido ?? atual;
  }

  // Compara o nome sem diferenciar maiúsculas e acentos
  private async garantirNomeLivre(
    model: Model<any>,
    campo: 'nome' | 'name',
    nome: string,
    ignorarId?: string,
  ) {
    const filtro: Record<string, unknown> = { [campo]: nome };
    if (ignorarId) filtro._id = { $ne: ignorarId };

    const existe = await model
      .findOne(filtro)
      .collation({ locale: 'pt', strength: 1 })
      .exec();
    if (existe) {
      throw new ConflictException('Já existe um produto com esse nome.');
    }
  }

  // Resposta da API com os mesmos nomes de campo para comida e bebida
  private deComida(f: FoodDocument) {
    return {
      id: String(f._id),
      categoria: f.categoria,
      nome: f.nome,
      descricao: f.descricao,
      preco: f.preco,
      precoAntigo: f.precoAntigo,
      imagem: f.imagem,
      estoque: f.estoque,
      disponivel: f.disponivel,
    };
  }

  private deBebida(d: DrinkDocument) {
    return {
      id: String(d._id),
      categoria: d.type === 'hot' ? 'quente' : 'gelada',
      nome: d.name,
      descricao: d.description ?? '',
      preco: d.price,
      imagem: d.image ?? '',
      estoque: d.estoque,
      disponivel: d.disponivel,
    };
  }
}