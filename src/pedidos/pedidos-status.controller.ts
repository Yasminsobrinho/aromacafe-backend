import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';

import { AdminOnly } from '../auth/admin-only.decorator.js';
import { AtualizarPreferenciaWhatsAppDto } from './dto/atualizar-preferencia-whatsapp.dto.js';
import { AtualizarStatusDto } from './dto/atualizar-status.dto.js';
import { STATUS } from './pedido-status.js';
import { PedidosService } from './pedidos.service.js';

/**
 * Acompanhamento e andamento do pedido. Fica num controller à parte para não
 * mexer no PedidosController existente (mesmos prefixos `pedidos` e `orders`).
 */
@ApiTags('Pedidos')
@Controller(['pedidos', 'orders'])
export class PedidosStatusController {
  constructor(private readonly pedidos: PedidosService) {}

  /** Público: o cliente acompanha com o código recebido (ex.: AC-7K2M9Q). */
  @Get('acompanhar/:codigo')
  @Header('Cache-Control', 'no-store')
  acompanhar(@Param('codigo') codigo: string, @Headers('x-chave-resumo') chaveResumo?: string) {
    return this.pedidos.acompanhar(codigo, chaveResumo);
  }

  @Patch('acompanhar/:codigo/whatsapp')
  @Header('Cache-Control', 'no-store')
  atualizarPreferenciaWhatsApp(
    @Param('codigo') codigo: string,
    @Body() dto: AtualizarPreferenciaWhatsAppDto,
  ) {
    return this.pedidos.atualizarPreferenciaWhatsApp(codigo, dto.receberWhatsApp);
  }

  @Patch('acompanhar/:codigo/cancelar')
  @Header('Cache-Control', 'no-store')
  cancelar(@Param('codigo') codigo: string, @Headers('x-chave-resumo') chaveResumo?: string) {
    return this.pedidos.cancelarPeloCliente(codigo, chaveResumo);
  }

  @Get('admin/lista')
  @AdminOnly()
  @ApiQuery({ name: 'status', required: false, enum: STATUS })
  listar(@Query('status') status?: string) {
    return this.pedidos.listar(status);
  }

  @Patch(':numero/status')
  @AdminOnly()
  atualizarStatus(
    @Param('numero', ParseIntPipe) numero: number,
    @Body() dto: AtualizarStatusDto,
  ) {
    return this.pedidos.atualizarStatus(numero, dto.status, dto.nota);
  }
}
