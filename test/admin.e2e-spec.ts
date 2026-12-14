import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AdminController } from '../src/pedidos/admin.controller.js';
import { PedidosService } from '../src/pedidos/pedidos.service.js';

describe('AdminController (e2e)', () => {
  let app: INestApplication;
  let tokenAdmin: string;
  let tokenCliente: string;
  const service = {
    resumoAdministrativo: vi.fn().mockResolvedValue({ pedidosHoje: 2, vendasHoje: 45, vendasMes: 320, totalPedidos: 8, pedidosRecentes: [] }),
    listarPedidos: vi.fn().mockResolvedValue({ total: 1, data: [{ numero: 10001 }] }),
    atualizarStatus: vi.fn().mockResolvedValue({ numero: 10001, status: 'preparando' }),
    listarEstoqueBaixo: vi.fn().mockResolvedValue({ total: 1, data: [{ id: 'abc', nome: 'Café', estoque: 2 }] }),
    atualizarEstoque: vi.fn().mockResolvedValue({ estoque: 10 }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'chave-de-teste-admin' })],
      controllers: [AdminController],
      providers: [{ provide: PedidosService, useValue: service }],
    }).compile();
    const jwt = moduleRef.get(JwtService);
    tokenAdmin = await jwt.signAsync({ sub: '1', email: 'admin@example.com', role: 'admin' });
    tokenCliente = await jwt.signAsync({ sub: '2', email: 'cliente@example.com', role: 'user' });
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => app?.close());

  it('restringe o painel à equipe autenticada', async () => {
    await request(app.getHttpServer()).get('/api/admin/dashboard').expect(401);
    await request(app.getHttpServer()).get('/api/admin/dashboard').set('Authorization', 'Bearer inválido').expect(401);
    await request(app.getHttpServer()).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokenCliente}`).expect(403);
  });

  it('retorna os indicadores do painel', async () => {
    await request(app.getHttpServer()).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokenAdmin}`).expect(200).expect(({ body }) => {
      expect(body.pedidosHoje).toBe(2);
      expect(body.vendasMes).toBe(320);
    });
  });

  it('lista pedidos para a administração', async () => {
    await request(app.getHttpServer()).get('/api/admin/pedidos').set('Authorization', `Bearer ${tokenAdmin}`).expect(200).expect(({ body }) => {
      expect(body.total).toBe(1);
      expect(body.data[0].numero).toBe(10001);
    });
  });

  it('atualiza o status de um pedido', async () => {
    await request(app.getHttpServer()).patch('/api/admin/pedidos/10001/status').set('Authorization', `Bearer ${tokenAdmin}`).send({ status: 'saiu_para_entrega' }).expect(200);
    expect(service.atualizarStatus).toHaveBeenCalledWith(10001, 'saiu_para_entrega', undefined);
  });

  it('consulta produtos com estoque baixo', async () => {
    await request(app.getHttpServer()).get('/api/admin/estoque-baixo').set('Authorization', `Bearer ${tokenAdmin}`).expect(200).expect(({ body }) => {
      expect(body.total).toBe(1);
      expect(body.data[0].nome).toBe('Café');
    });
  });
});
