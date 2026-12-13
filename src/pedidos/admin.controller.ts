import { BadRequestException, Body, Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard.js';
import { PedidosService } from './pedidos.service.js';

class AtualizarStatusDto {
  @IsIn(['recebido', 'preparando', 'entregue', 'cancelado']) status: string;
}
class AtualizarEstoqueDto {
  @Type(() => Number) @IsInt() @Min(0) estoque: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) estoqueMinimo?: number;
}

@ApiTags('Administração')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Get('dashboard') dashboard() { return this.pedidosService.resumoAdministrativo(); }
  @Get('pedidos') pedidos(@Query('limite') limite?: string) {
    const n = Number(limite ?? 100);
    return this.pedidosService.listarPedidos(Number.isInteger(n) ? Math.min(Math.max(n, 1), 500) : 100);
  }
  @Patch('pedidos/:numero/status') status(@Param('numero', ParseIntPipe) numero: number, @Body() dto: AtualizarStatusDto) {
    return this.pedidosService.atualizarStatus(numero, dto.status);
  }
  @Get('produtos') produtos() { return this.pedidosService.listarProdutosAdministrativos(); }
  @Get('estoque-baixo') estoqueBaixo() { return this.pedidosService.listarEstoqueBaixo(); }
  @Patch('produtos/:tipo/:id/estoque') estoque(@Param('tipo') tipo: 'food' | 'drink', @Param('id') id: string, @Body() dto: AtualizarEstoqueDto) {
    if (tipo !== 'food' && tipo !== 'drink') throw new BadRequestException('Tipo de produto inválido.');
    return this.pedidosService.atualizarEstoque(tipo, id, dto.estoque, dto.estoqueMinimo);
  }
}
