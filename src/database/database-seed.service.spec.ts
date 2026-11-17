import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { HistoricoCompra } from '../historico-compras/historico-compra.schema';
import { Produto } from '../produtos/produto.schema';
import { PRODUTOS_INICIAIS } from '../produtos/produtos.seed';
import { Usuario } from '../usuarios/usuario.schema';
import { HISTORICO_INICIAL, USUARIOS_INICIAIS } from './seed-data';
import { DatabaseSeedService } from './database-seed.service';

describe('DatabaseSeedService', () => {
  let service: DatabaseSeedService;
  const usuarioId = new Types.ObjectId();
  const produtoIds = new Map(
    PRODUTOS_INICIAIS.map((produto) => [produto.id, new Types.ObjectId()]),
  );
  const usuarioQuery = {
    select: jest.fn(),
    lean: jest.fn(),
    exec: jest.fn(),
  };
  const produtoQuery = {
    select: jest.fn(),
    lean: jest.fn(),
    exec: jest.fn(),
  };
  const produtoModel = {
    bulkWrite: jest.fn(),
    find: jest.fn(),
  };
  const usuarioModel = {
    bulkWrite: jest.fn(),
    find: jest.fn(),
  };
  const historicoModel = {
    bulkWrite: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    usuarioQuery.select.mockReturnThis();
    usuarioQuery.lean.mockReturnThis();
    usuarioQuery.exec.mockResolvedValue(
      USUARIOS_INICIAIS.map((usuario) => ({
        _id: usuarioId,
        email: usuario.email,
        endereco: usuario.endereco,
      })),
    );
    produtoQuery.select.mockReturnThis();
    produtoQuery.lean.mockReturnThis();
    produtoQuery.exec.mockResolvedValue(
      PRODUTOS_INICIAIS.map((produto) => ({
        _id: produtoIds.get(produto.id),
        id: produto.id,
      })),
    );
    usuarioModel.find.mockReturnValue(usuarioQuery);
    produtoModel.find.mockReturnValue(produtoQuery);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseSeedService,
        {
          provide: getModelToken(Produto.name),
          useValue: produtoModel as unknown as Model<Produto>,
        },
        {
          provide: getModelToken(Usuario.name),
          useValue: usuarioModel as unknown as Model<Usuario>,
        },
        {
          provide: getModelToken(HistoricoCompra.name),
          useValue: historicoModel as unknown as Model<HistoricoCompra>,
        },
      ],
    }).compile();

    service = module.get<DatabaseSeedService>(DatabaseSeedService);
  });

  it('seeds frontend products, merged sample products, users, and purchase history', async () => {
    await service.onModuleInit();

    expect(PRODUTOS_INICIAIS).toHaveLength(33);
    expect(PRODUTOS_INICIAIS.every((produto) => produto.estoque >= 0)).toBe(true);
    expect(
      new Set(PRODUTOS_INICIAIS.map((produto) => produto.nome.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase())).size,
    ).toBe(PRODUTOS_INICIAIS.length);
    expect(USUARIOS_INICIAIS).toHaveLength(15);
    expect(HISTORICO_INICIAL).toHaveLength(15);
    expect(produtoModel.bulkWrite).toHaveBeenCalledTimes(2);
    expect(produtoModel.bulkWrite.mock.calls[0][0]).toHaveLength(33);
    expect(produtoModel.bulkWrite.mock.calls[0][0][0].updateOne.update.$setOnInsert)
      .toEqual(PRODUTOS_INICIAIS[0]);
    expect(usuarioModel.bulkWrite).toHaveBeenCalledTimes(1);
    expect(usuarioModel.bulkWrite.mock.calls[0][0]).toHaveLength(15);
    expect(USUARIOS_INICIAIS.every((usuario) => usuario.senha.startsWith('scrypt$')))
      .toBe(true);
    expect(historicoModel.bulkWrite).toHaveBeenCalledTimes(1);
    expect(historicoModel.bulkWrite.mock.calls[0][0]).toHaveLength(15);
    expect(
      historicoModel.bulkWrite.mock.calls[0][0][0].updateOne.update.$setOnInsert.itens[0]
        .produtoId,
    ).toBeInstanceOf(Types.ObjectId);
  });
});
