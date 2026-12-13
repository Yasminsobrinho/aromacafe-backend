import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AdminController } from '../src/pedidos/admin.controller.js';
import { PedidosService } from '../src/pedidos/pedidos.service.js';
import { AdminGuard } from '../src/auth/admin.guard.js';

describe('AdminController (e2e)', () => {
  let app: INestApplication;
  const service = {
    resumoAdministrativo: vi.fn().mockResolvedValue({ pedidosHoje: 2, vendasHoje: 45, vendasMes: 320, totalPedidos: 8, pedidosRecentes: [] }),
    listarPedidos: vi.fn().mockResolvedValue({ total: 1, data: [{ numero: 10001 }] }),
    atualizarStatus: vi.fn().mockResolvedValue({ numero: 10001, status: 'preparando' }),
    listarEstoqueBaixo: vi.fn().mockResolvedValue({ total: 1, data: [{ id: 'abc', nome: 'Café', estoque: 2 }] }),
    atualizarEstoque: vi.fn().mockResolvedValue({ estoque: 10 }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [{ provide: PedidosService, useValue: service }, { provide: AdminGuard, useValue: { canActivate: () => true } }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => app.close());

  it('retorna os indicadores do painel', async () => {
    await request(app.getHttpServer()).get('/api/admin/dashboard').expect(200).expect(({ body }) => {
      expect(body.pedidosHoje).toBe(2);
      expect(body.vendasMes).toBe(320);
    });
  });

  it('lista pedidos para a administração', async () => {
    await request(app.getHttpServer()).get('/api/admin/pedidos').expect(200).expect(({ body }) => {
      expect(body.total).toBe(1);
      expect(body.data[0].numero).toBe(10001);
    });
  });

  it('atualiza o status de um pedido', async () => {
    await request(app.getHttpServer()).patch('/api/admin/pedidos/10001/status').send({ status: 'preparando' }).expect(200);
    expect(service.atualizarStatus).toHaveBeenCalledWith(10001, 'preparando');
  });

  it('consulta produtos com estoque baixo', async () => {
    await request(app.getHttpServer()).get('/api/admin/estoque-baixo').expect(200).expect(({ body }) => {
      expect(body.total).toBe(1);
      expect(body.data[0].nome).toBe('Café');
    });
  });
});
