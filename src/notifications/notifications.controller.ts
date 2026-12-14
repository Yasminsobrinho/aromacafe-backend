import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { isValidObjectId } from 'mongoose';

import { AdminOnly } from '../auth/admin-only.decorator.js';
import { NotificationsService } from './notifications.service.js';
import { STATUS_NOTIFICACAO } from './schemas/notificacao.schema.js';

@ApiTags('notificações')
@Controller('notifications')
@AdminOnly()
export class NotificationsController {
  constructor(private readonly notificacoes: NotificationsService) {}

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: STATUS_NOTIFICACAO })
  listar(@Query('status') status?: string) {
    if (status && !(STATUS_NOTIFICACAO as readonly string[]).includes(status)) {
      throw new BadRequestException('status inválido');
    }
    return this.notificacoes.listar(status);
  }

  @Post(':id/retry')
  async reenviar(@Param('id') id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Id inválido');
    const ok = await this.notificacoes.reenviar(id);
    if (!ok) throw new NotFoundException('Notificação com falha não encontrada');
    return { ok: true };
  }
}