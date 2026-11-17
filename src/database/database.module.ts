import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HistoricoCompra, HistoricoCompraSchema } from '../historico-compras/historico-compra.schema';
import { Produto, ProdutoSchema } from '../produtos/produto.schema';
import { Usuario, UsuarioSchema } from '../usuarios/usuario.schema';
import { DatabaseSeedService } from './database-seed.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Produto.name, schema: ProdutoSchema },
      { name: Usuario.name, schema: UsuarioSchema },
      { name: HistoricoCompra.name, schema: HistoricoCompraSchema },
    ]),
  ],
  providers: [DatabaseSeedService],
  exports: [MongooseModule],
})
export class DatabaseModule {}
