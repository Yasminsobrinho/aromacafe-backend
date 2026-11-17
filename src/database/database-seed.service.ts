import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { HistoricoCompra } from '../historico-compras/historico-compra.schema';
import { Produto } from '../produtos/produto.schema';
import { PRODUTOS_INICIAIS } from '../produtos/produtos.seed';
import { Usuario } from '../usuarios/usuario.schema';
import {
  ENDERECOS_HISTORICO,
  HISTORICO_INICIAL,
  USUARIOS_INICIAIS,
} from './seed-data';

@Injectable()
export class DatabaseSeedService implements OnModuleInit {
  constructor(
    @InjectModel(Produto.name)
    private readonly produtoModel: Model<Produto>,
    @InjectModel(Usuario.name)
    private readonly usuarioModel: Model<Usuario>,
    @InjectModel(HistoricoCompra.name)
    private readonly historicoModel: Model<HistoricoCompra>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedProdutos();
    await this.seedUsuarios();
    await this.seedHistorico();
  }

  private async seedProdutos(): Promise<void> {
    await this.produtoModel.bulkWrite(
      PRODUTOS_INICIAIS.map((produto) => ({
        updateOne: {
          filter: { id: produto.id },
          update: { $setOnInsert: produto },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    await this.produtoModel.bulkWrite(
      PRODUTOS_INICIAIS.flatMap((produto) => [
        {
          updateOne: {
            filter: { id: produto.id, estoque: { $exists: false } },
            update: { $set: { estoque: produto.estoque } },
          },
        },
        {
          updateOne: {
            filter: { id: produto.id, disponivel: { $exists: false } },
            update: { $set: { disponivel: produto.disponivel } },
          },
        },
      ]),
      { ordered: false },
    );
  }

  private async seedUsuarios(): Promise<void> {
    await this.usuarioModel.bulkWrite(
      USUARIOS_INICIAIS.map((usuario) => ({
        updateOne: {
          filter: { email: usuario.email },
          update: { $setOnInsert: usuario },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  private async seedHistorico(): Promise<void> {
    const usuarioEmails = [...new Set(HISTORICO_INICIAL.map((pedido) => pedido.clienteEmail))];
    const produtoIds = [
      ...new Set(HISTORICO_INICIAL.flatMap((pedido) => pedido.itens.map((item) => item.produtoId))),
    ];
    const [usuarios, produtos] = await Promise.all([
      this.usuarioModel
        .find({ email: { $in: usuarioEmails } })
        .select('_id email')
        .lean()
        .exec(),
      this.produtoModel
        .find({ id: { $in: produtoIds } })
        .select('_id id')
        .lean()
        .exec(),
    ]);

    const usuariosPorEmail = new Map(
      usuarios.map((usuario) => [usuario.email, usuario]),
    );
    const produtosPorId = new Map(produtos.map((produto) => [produto.id, produto]));

    await this.historicoModel.bulkWrite(
      HISTORICO_INICIAL.map((compra) => {
        const usuario = usuariosPorEmail.get(compra.clienteEmail);
        if (!usuario) {
          throw new Error(
            `Usuário de seed "${compra.clienteEmail}" não foi encontrado.`,
          );
        }

        const itens = compra.itens.map((item) => {
          const produto = produtosPorId.get(item.produtoId);
          if (!produto) {
            throw new Error(
              `Produto de seed "${item.produtoId}" não foi encontrado.`,
            );
          }

          return {
            produtoId: produto._id,
            nome: item.nome,
            quantidade: item.quantidade,
            precoUnitario: Types.Decimal128.fromString(item.precoUnitario),
            subtotal: Types.Decimal128.fromString(item.subtotal),
          };
        });

        const dataCompra = new Date(compra.dataCompra);
        return {
          updateOne: {
            filter: { clienteId: usuario._id, dataCompra },
            update: {
              $setOnInsert: {
                clienteId: usuario._id,
                dataCompra,
                status: compra.status,
                formaPagamento: compra.formaPagamento,
                enderecoEntrega: ENDERECOS_HISTORICO[compra.clienteEmail],
                itens,
                frete: Types.Decimal128.fromString(compra.frete),
                desconto: Types.Decimal128.fromString(compra.desconto),
                valorTotal: Types.Decimal128.fromString(compra.valorTotal),
              },
            },
            upsert: true,
          },
        };
      }),
      { ordered: false },
    );
  }
}
