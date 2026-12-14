import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import {
  Notificacao,
  NotificacaoSchema,
} from './schemas/notificacao.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notificacao.name, schema: NotificacaoSchema },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}