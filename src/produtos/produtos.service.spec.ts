import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import type { Model } from 'mongoose';
import { Produto } from './produto.schema';
import { ProdutosService } from './produtos.service';

describe('ProdutosService', () => {
  let service: ProdutosService;
  const query = {
    sort: jest.fn(),
    lean: jest.fn(),
    exec: jest.fn(),
  };
  const produtoModel = {
    find: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    query.sort.mockReturnThis();
    query.lean.mockReturnThis();
    produtoModel.find.mockReturnValue(query);
    produtoModel.findOne.mockReturnValue(query);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProdutosService,
        {
          provide: getModelToken(Produto.name),
          useValue: produtoModel as unknown as Model<Produto>,
        },
      ],
    }).compile();

    service = module.get<ProdutosService>(ProdutosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('filters catalog records by category and search term', async () => {
    query.exec.mockResolvedValue([]);

    await service.findAll({ categoria: 'doces', busca: 'morango' });

    expect(produtoModel.find).toHaveBeenCalledWith({
      categoria: 'doces',
      $or: [{ nome: /morango/i }, { descricao: /morango/i }],
    });
  });
});
