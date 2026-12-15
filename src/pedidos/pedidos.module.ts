import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { PedidosController } from './pedidos.controller.js';
import { PedidosStatusController } from './pedidos-status.controller.js';
import { PedidosService } from './pedidos.service.js';
import { AdminController } from './admin.controller.js';
import { Pedido, PedidoSchema } from './schemas/pedido.schema.js';

import { Food, FoodSchema } from '../foods/schemas/food.schema.js';
import { Drink, DrinkSchema } from '../drinks/schemas/drink.schema.js';

import { DeliveryModule } from '../delivery/delivery.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ReversaoOrderService } from '../payments/reversao-order.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Pedido.name, schema: PedidoSchema },
      { name: Food.name, schema: FoodSchema },
      { name: Drink.name, schema: DrinkSchema },
    ]),
    DeliveryModule,
    NotificationsModule,
  ],
  controllers: [PedidosController, PedidosStatusController, AdminController],
  providers: [PedidosService, ReversaoOrderService],
  exports: [PedidosService],
})
export class PedidosModule {}
