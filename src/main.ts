import { setServers } from 'node:dns';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { AppModule, ObserveInstrument } from './app.module';

setServers(['8.8.8.8', '1.1.1.1']);

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  const config = app.get(ConfigService);

  const frontendOrigins = config
    .get<string>('FRONTEND_URL', 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (frontendOrigins.length === 0) {
    throw new Error(
      'FRONTEND_URL deve conter pelo menos uma origem permitida.',
    );
  }

  app.enableCors({
    origin: frontendOrigins,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api', {
    exclude: [{ path: '', method: RequestMethod.GET }],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerPath = config.get<string>('SWAGGER_PATH', 'docs');

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Aroma Café API')
    .setDescription(
      'Contrato HTTP do catálogo Aroma Café. As rotas da API usam o prefixo /api.',
    )
    .setVersion('1.0.0')
    .build();

  const documentFactory = () =>
    SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup(swaggerPath, app, documentFactory, {
    jsonDocumentUrl: `${swaggerPath}-json`,
  });

  const port = Number(config.get<string>('PORT', '3000'));

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
  }

  await app.listen(port);
}

void bootstrap();
