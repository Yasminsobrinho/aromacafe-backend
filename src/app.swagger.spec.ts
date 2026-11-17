import { RequestMethod } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health/health.controller';
import { MenuController } from './menu/menu.controller';
import { ApiCatalogController } from './produtos/api-catalog.controller';
import { ProdutosController } from './produtos/produtos.controller';
import { ProdutosService } from './produtos/produtos.service';

describe('OpenAPI contract', () => {
  it('documents all public API routes under the /api prefix', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AppController,
        HealthController,
        MenuController,
        ProdutosController,
        ApiCatalogController,
      ],
      providers: [
        AppService,
        {
          provide: ProdutosService,
          useValue: { findAll: jest.fn(), findOne: jest.fn() },
        },
      ],
    }).compile();
    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api', {
      exclude: [{ path: '', method: RequestMethod.GET }],
    });
    await app.init();

    try {
      const document = SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle('Aroma Café API')
          .setVersion('1.0.0')
          .build(),
      );

      expect(Object.keys(document.paths).sort()).toEqual([
        '/',
        '/api/drinks',
        '/api/foods',
        '/api/foods/{categoria}',
        '/api/health',
        '/api/menu',
        '/api/menu/{id}',
        '/api/produtos',
        '/api/produtos/{id}',
      ]);
      expect(document.paths['/api/menu']?.get?.parameters).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'categoria', in: 'query' }),
          expect.objectContaining({ name: 'busca', in: 'query' }),
        ]),
      );
    } finally {
      await app.close();
    }
  });
});
