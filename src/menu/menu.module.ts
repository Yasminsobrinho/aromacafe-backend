import { Module } from '@nestjs/common';
import { ProdutosModule } from '../produtos/produtos.module';
import { MenuController } from './menu.controller';

@Module({
  imports: [ProdutosModule],
  controllers: [MenuController],
})
export class MenuModule {}
