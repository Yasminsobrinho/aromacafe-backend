import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ProdutosService } from '../produtos/produtos.service';
import { HttpErrorDto } from '../produtos/dto/api-catalog.dto';
import { MenuItemDto } from './dto/menu-item.dto';
import { MenuQueryDto } from './dto/menu-query.dto';

@Controller('menu')
@ApiTags('Menu')
export class MenuController {
  constructor(private readonly produtosService: ProdutosService) {}

  @Get()
  @ApiOperation({ summary: 'Lista e filtra os itens do menu.' })
  @ApiOkResponse({ type: MenuItemDto, isArray: true })
  @ApiBadRequestResponse({
    description: 'Categoria inválida.',
    type: HttpErrorDto,
  })
  findAll(@Query() query: MenuQueryDto): Promise<MenuItemDto[]> {
    return this.produtosService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca um item do menu pelo identificador.' })
  @ApiParam({ name: 'id', example: 'espresso' })
  @ApiOkResponse({ type: MenuItemDto })
  @ApiNotFoundResponse({
    description: 'Item não encontrado.',
    type: HttpErrorDto,
  })
  findOne(@Param('id') id: string): Promise<MenuItemDto> {
    return this.produtosService.findOne(id);
  }
}
