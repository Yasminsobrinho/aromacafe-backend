import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { MenuItemDto } from '../menu/dto/menu-item.dto';
import { MenuQueryDto } from '../menu/dto/menu-query.dto';
import { HttpErrorDto } from './dto/api-catalog.dto';
import { ProdutosService } from './produtos.service';

@Controller('produtos')
@ApiTags('Produtos')
export class ProdutosController {
  constructor(private readonly produtosService: ProdutosService) {}

  @Get()
  @ApiOperation({ summary: 'Lista e filtra os produtos.' })
  @ApiOkResponse({ type: MenuItemDto, isArray: true })
  @ApiBadRequestResponse({ description: 'Categoria inválida.', type: HttpErrorDto })
  findAll(@Query() query: MenuQueryDto): Promise<MenuItemDto[]> {
    return this.produtosService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca um produto pelo identificador.' })
  @ApiParam({ name: 'id', example: 'espresso' })
  @ApiOkResponse({ type: MenuItemDto })
  @ApiNotFoundResponse({ description: 'Produto não encontrado.', type: HttpErrorDto })
  findOne(@Param('id') id: string): Promise<MenuItemDto> {
    return this.produtosService.findOne(id);
  }
}
