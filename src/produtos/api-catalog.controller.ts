import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  CatalogListResponseDto,
  DrinkListResponseDto,
  HttpErrorDto,
} from './dto/api-catalog.dto';
import { ProdutosService } from './produtos.service';
import { isCategoriaProduto } from './produtos.seed';

@Controller()
@ApiTags('Catálogo')
export class ApiCatalogController {
  constructor(private readonly produtosService: ProdutosService) {}

  @Get('foods')
  @ApiOperation({ summary: 'Lista os alimentos do catálogo.' })
  @ApiOkResponse({ type: CatalogListResponseDto })
  async findFoods(): Promise<CatalogListResponseDto> {
    const data = (await this.produtosService.findAll()).filter(
      (produto) => produto.categoria !== 'bebidas',
    );
    return { total: data.length, data };
  }

  @Get('foods/:categoria')
  @ApiOperation({ summary: 'Lista alimentos de uma categoria.' })
  @ApiParam({ name: 'categoria', enum: ['salgados', 'doces'] })
  @ApiOkResponse({ type: CatalogListResponseDto })
  @ApiNotFoundResponse({
    description: 'Categoria de comida não encontrada.',
    type: HttpErrorDto,
  })
  async findFoodsByCategory(
    @Param('categoria') categoria: string,
  ): Promise<CatalogListResponseDto> {
    if (!isCategoriaProduto(categoria) || categoria === 'bebidas') {
      throw new NotFoundException('Categoria de comida não encontrada.');
    }

    const data = await this.produtosService.findAll({ categoria });
    return { total: data.length, data };
  }

  @Get('drinks')
  @ApiOperation({ summary: 'Lista as bebidas do catálogo.' })
  @ApiOkResponse({ type: DrinkListResponseDto })
  async findDrinks(): Promise<DrinkListResponseDto> {
    const drinks = await this.produtosService.findAll({ categoria: 'bebidas' });
    const data = drinks.map((drink) => ({
      id: drink.id,
      name: drink.nome,
      type: drink.tipo ?? 'hot',
      price: drink.preco,
      description: drink.descricao,
      image: drink.imagem,
    }));

    return { total: data.length, data };
  }
}
