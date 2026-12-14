import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { DeliveryController } from './delivery.controller.js';
import { DeliveryService } from './delivery.service.js';
import {
  DeliveryZone,
  DeliveryZoneSchema,
} from './schemas/delivery-zone.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DeliveryZone.name, schema: DeliveryZoneSchema },
    ]),
  ],
  controllers: [DeliveryController],
  providers: [DeliveryService],
  exports: [DeliveryService],
})
export class DeliveryModule {}