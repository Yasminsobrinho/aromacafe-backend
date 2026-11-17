import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ApiCatalogController } from './api-catalog.controller';
import { ProdutosController } from './produtos.controller';
import { ProdutosService } from './produtos.service';

@Module({
  imports: [DatabaseModule],
  controllers: [ApiCatalogController, ProdutosController],
  providers: [ProdutosService],
  exports: [ProdutosService],
})
export class ProdutosModule {}
