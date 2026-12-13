
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Pedido } from './schemas/pedido.schema.js';
import { CreatePedidoDto } from './dto/create-pedido.dto.js';

import { Food } from '../foods/schemas/food.schema.js';
import { Drink } from '../drinks/schemas/drink.schema.js';

@Injectable()
export class PedidosService {
  constructor(
    @InjectModel(Pedido.name)
    private readonly pedidoModel: Model<Pedido>,

    @InjectModel(Food.name)
    private readonly foodModel: Model<Food>,

    @InjectModel(Drink.name)
    private readonly drinkModel: Model<Drink>,
  ) {}

  async create(dto: CreatePedidoDto) {
    const itensCalculados = [];
    const estoqueItens: { tipo: 'food' | 'drink'; id: string; quantidade: number }[] = [];

    for (const item of dto.itens) {
      let nome: string;
      let preco: number;

      if (item.tipo === 'food') {
        const produto = await this.foodModel
          .findById(item.produtoId)
          .exec();

        if (!produto) {
          throw new NotFoundException(
            `Comida não encontrada: ${item.produtoId}`,
          );
        }

        nome = produto.nome;
        preco = produto.preco;
        if (typeof produto.estoque === 'number') estoqueItens.push({ tipo: 'food', id: item.produtoId, quantidade: item.quantidade });
      } else {
        const produto = await this.drinkModel
          .findById(item.produtoId)
          .exec();

        if (!produto) {
          throw new NotFoundException(
            `Bebida não encontrada: ${item.produtoId}`,
          );
        }

        nome = produto.name;
        preco = produto.price;
        if (typeof produto.estoque === 'number') estoqueItens.push({ tipo: 'drink', id: item.produtoId, quantidade: item.quantidade });
      }

      if (!Number.isFinite(preco) || preco < 0) {
        throw new BadRequestException(
          'Preço inválido no cadastro do produto.',
        );
      }

      itensCalculados.push({
        produtoId: item.produtoId,
        tipo: item.tipo,
        nome,
        preco,
        quantidade: item.quantidade,
      });
    }

    const subtotal = itensCalculados.reduce(
      (soma, item) => soma + item.preco * item.quantidade,
      0,
    );

    // Descontos serão calculados pelo backend
    // quando as regras de promoção forem implementadas.
    const desconto = 0;

    const total = subtotal - desconto;

    if (
      dto.formaPagamento === 'Dinheiro' &&
      dto.valorTroco !== undefined &&
      dto.valorTroco <= total
    ) {
      throw new BadRequestException(
        'O valor para o troco deve ser maior que o total.',
      );
    }

    const numero =
      (await this.pedidoModel.countDocuments()) + 10001;

    // Produtos com estoque inicializado têm baixa automática no checkout.
    // Produtos antigos sem contagem inicial continuam vendendo até a equipe cadastrá-la.
    const baixasAplicadas: typeof estoqueItens = [];
    try {
      for (const item of estoqueItens) {
        const model: Model<any> = item.tipo === 'food' ? this.foodModel : this.drinkModel;
        const atualizado = await model.findOneAndUpdate(
          { _id: item.id, estoque: { $gte: item.quantidade } },
          { $inc: { estoque: -item.quantidade } },
          { new: true },
        ).exec();
        if (!atualizado) throw new BadRequestException(`Estoque insuficiente para o produto ${item.id}.`);
        baixasAplicadas.push(item);
      }
    } catch (erro) {
      for (const item of baixasAplicadas) {
        const model: Model<any> = item.tipo === 'food' ? this.foodModel : this.drinkModel;
        await model.updateOne({ _id: item.id }, { $inc: { estoque: item.quantidade } }).exec();
      }
      throw erro;
    }

    let pedido: any;
    try {
      pedido = await this.pedidoModel.create({
      numero,
      cliente: {
        nome: dto.nome,
        email: dto.email,
        telefone: dto.telefone,
        cep: dto.cep,
        endereco: dto.endereco,
        numero: dto.numero,
        bairro: dto.bairro,
        complemento: dto.complemento,
      },
      itens: itensCalculados,
      formaPagamento: dto.formaPagamento,
      tipoCartao: dto.tipoCartao,
      valorTroco: dto.valorTroco,
      subtotal,
      desconto,
      total,
      });
    } catch (erro) {
      for (const item of baixasAplicadas) {
        const model: Model<any> = item.tipo === 'food' ? this.foodModel : this.drinkModel;
        await model.updateOne({ _id: item.id }, { $inc: { estoque: item.quantidade } }).exec();
      }
      throw erro;
    }

    return {
      numero: pedido.numero,
      total: pedido.total,
      desconto: pedido.desconto,
    };
  }

  async listarPedidos(limite = 100) {
    const pedidos = await this.pedidoModel.find().sort({ createdAt: -1 }).limit(limite).lean().exec();
    return { total: pedidos.length, data: pedidos };
  }

  async atualizarStatus(numero: number, status: string) {
    const permitidos = ['recebido', 'preparando', 'entregue', 'cancelado'];
    if (!permitidos.includes(status)) throw new BadRequestException('Status inválido.');
    const pedido = await this.pedidoModel.findOneAndUpdate(
      { numero }, { $set: { status } }, { new: true },
    ).lean().exec();
    if (!pedido) throw new NotFoundException('Pedido não encontrado.');
    return pedido;
  }

  async resumoAdministrativo() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const [pedidosHoje, vendasHoje, vendasMes, totalPedidos, pedidosRecentes] = await Promise.all([
      this.pedidoModel.countDocuments({ createdAt: { $gte: hoje }, status: { $ne: 'cancelado' } }),
      this.pedidoModel.aggregate([{ $match: { createdAt: { $gte: hoje }, status: { $ne: 'cancelado' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      this.pedidoModel.aggregate([{ $match: { createdAt: { $gte: inicioMes }, status: { $ne: 'cancelado' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      this.pedidoModel.countDocuments(),
      this.pedidoModel.find().sort({ createdAt: -1 }).limit(5).lean().exec(),
    ]);
    return {
      pedidosHoje,
      vendasHoje: vendasHoje[0]?.total ?? 0,
      vendasMes: vendasMes[0]?.total ?? 0,
      totalPedidos,
      pedidosRecentes,
    };
  }

  async listarProdutosAdministrativos() {
    const [comidas, bebidas] = await Promise.all([
      this.foodModel.find().lean().exec(),
      this.drinkModel.find().lean().exec(),
    ]);
    return {
      total: comidas.length + bebidas.length,
      data: [
        ...comidas.map((p: any) => ({ id: String(p._id), tipo: 'food', nome: p.nome, estoque: p.estoque ?? null, estoqueMinimo: p.estoqueMinimo ?? 5 })),
        ...bebidas.map((p: any) => ({ id: String(p._id), tipo: 'drink', nome: p.name, estoque: p.estoque ?? null, estoqueMinimo: p.estoqueMinimo ?? 5 })),
      ],
    };
  }

  async listarEstoqueBaixo() {
    const [comidas, bebidas] = await Promise.all([
      this.foodModel.find({ estoque: { $ne: null }, $expr: { $lte: ['$estoque', '$estoqueMinimo'] } }).lean().exec(),
      this.drinkModel.find({ estoque: { $ne: null }, $expr: { $lte: ['$estoque', '$estoqueMinimo'] } }).lean().exec(),
    ]);
    return {
      total: comidas.length + bebidas.length,
      data: [
        ...comidas.map((p: any) => ({ id: String(p._id), tipo: 'food', nome: p.nome, estoque: p.estoque, estoqueMinimo: p.estoqueMinimo })),
        ...bebidas.map((p: any) => ({ id: String(p._id), tipo: 'drink', nome: p.name, estoque: p.estoque, estoqueMinimo: p.estoqueMinimo })),
      ],
    };
  }

  async atualizarEstoque(tipo: 'food' | 'drink', id: string, estoque: number, estoqueMinimo?: number) {
    if (!Number.isInteger(estoque) || estoque < 0) throw new BadRequestException('Estoque deve ser um número inteiro maior ou igual a zero.');
    if (estoqueMinimo !== undefined && (!Number.isInteger(estoqueMinimo) || estoqueMinimo < 0)) throw new BadRequestException('Estoque mínimo inválido.');
    const model: Model<any> = tipo === 'food' ? this.foodModel : this.drinkModel;
    const atualizado = await model.findByIdAndUpdate(id, { $set: { estoque, ...(estoqueMinimo === undefined ? {} : { estoqueMinimo }) } }, { new: true }).lean().exec();
    if (!atualizado) throw new NotFoundException('Produto não encontrado.');
    return atualizado;
  }

}
