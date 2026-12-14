import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';

import { AdminOnly } from '../auth/admin-only.decorator.js';
import { DeliveryService } from './delivery.service.js';
import { CreateZonaDto, UpdateZonaDto } from './dto/zona.dto.js';

@ApiTags('delivery')
@Controller('delivery')
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  /**
   * Frete e área atendida. O carrinho vive no front, então ele manda o subtotal.
   * Região fora da área responde 200 com `atendida: false` e o `motivo` pronto
   * para exibir; o pedido de verdade recalcula tudo no servidor.
   */
  @Get('quote')
  @ApiQuery({ name: 'cep', required: false, example: '22070-000' })
  @ApiQuery({ name: 'bairro', required: false, example: 'Copacabana' })
  @ApiQuery({ name: 'subtotal', required: false, example: 45.5 })
  quote(
    @Query('cep') cep?: string,
    @Query('bairro') bairro?: string,
    @Query('subtotal') subtotal?: string,
  ) {
    if ([cep, bairro, subtotal].some((campo) => campo !== undefined && typeof campo !== 'string')) {
      throw new BadRequestException('Use um único valor para cada parâmetro.');
    }
    let valor = 0;
    if (subtotal !== undefined && subtotal !== '') {
      valor = Number(subtotal.replace(',', '.'));
      if (!/^\d+(?:[.,]\d{1,2})?$/.test(subtotal) ||
          !Number.isSafeInteger(Math.round(valor * 100))) {
        throw new BadRequestException('subtotal inválido');
      }
    }
    return this.delivery.cotar({ cep, bairro, subtotal: valor });
  }

  /** Áreas atendidas (público, para mostrar no site). */
  @Get('zones')
  zonas() {
    return this.delivery.listarAtivas();
  }

  // ---------- Administração ----------

  @Get('zones/all')
  @AdminOnly()
  todas() {
    return this.delivery.listarTodas();
  }

  @Post('zones')
  @AdminOnly()
  criar(@Body() dto: CreateZonaDto) {
    return this.delivery.criar(dto);
  }

  @Put('zones/:id')
  @AdminOnly()
  atualizar(@Param('id') id: string, @Body() dto: UpdateZonaDto) {
    return this.delivery.atualizar(id, dto);
  }

  @Delete('zones/:id')
  @HttpCode(204)
  @AdminOnly()
  async desativar(@Param('id') id: string): Promise<void> {
    await this.delivery.desativar(id);
  }
}
