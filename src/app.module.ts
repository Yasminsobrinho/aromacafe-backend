import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller.js';
import { validateEnv } from './config/env.validation.js';
import { FoodsModule } from './foods/foods.module.js';
import { DrinksModule } from './drinks/drinks.module.js';
import { PedidosModule } from './pedidos/pedidos.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ProdutosModule } from './produtos/produtos.module.js';

@Module({
  imports: [
    // Lê e valida o .env em todo o projeto
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),

    // Conexão com o MongoDB Atlas
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI'),
      }),
    }),

    // Módulos iniciais da cafeteria
    FoodsModule,
    DrinksModule,
    PedidosModule,
    UsersModule,
    AuthModule,
    ProdutosModule,
  ],
  
  controllers: [AppController],
})
export class AppModule {}
