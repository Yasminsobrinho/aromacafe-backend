import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { CreateProdutoDto } from './dto/create-produto.dto.js';
import { UpdateProdutoDto } from './dto/update-produto.dto.js';
import { ProdutosService } from './produtos.service.js';

// Todas as rotas daqui exigem login (AuthGuard) e role 'admin' (AdminGuard)
@ApiTags('produtos')
@ApiBearerAuth()
@Controller('produtos')
@UseGuards(AuthGuard, AdminGuard)
export class ProdutosController {
  constructor(private readonly produtosService: ProdutosService) {}

  @Post()
  @ApiOperation({
    summary: 'Cria um produto (comida ou bebida) com estoque e disponibilidade',
  })
  @ApiCreatedResponse({ description: 'Produto criado' })
  @ApiBadRequestResponse({ description: 'Dados inválidos' })
  @ApiUnauthorizedResponse({ description: 'Sem token ou token inválido' })
  @ApiForbiddenResponse({ description: 'Usuário não é administrador' })
  @ApiConflictResponse({ description: 'Já existe produto com esse nome' })
  create(@Body() dto: CreateProdutoDto) {
    return this.produtosService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Edita um produto, incluindo estoque e disponibilidade',
  })
  @ApiOkResponse({ description: 'Produto atualizado' })
  @ApiBadRequestResponse({ description: 'Dados ou id inválidos' })
  @ApiUnauthorizedResponse({ description: 'Sem token ou token inválido' })
  @ApiForbiddenResponse({ description: 'Usuário não é administrador' })
  @ApiNotFoundResponse({ description: 'Produto não encontrado' })
  @ApiConflictResponse({ description: 'Já existe produto com esse nome' })
  update(@Param('id') id: string, @Body() dto: UpdateProdutoDto) {
    return this.produtosService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove um produto' })
  @ApiNoContentResponse({ description: 'Produto removido' })
  @ApiBadRequestResponse({ description: 'Id inválido' })
  @ApiUnauthorizedResponse({ description: 'Sem token ou token inválido' })
  @ApiForbiddenResponse({ description: 'Usuário não é administrador' })
  @ApiNotFoundResponse({ description: 'Produto não encontrado' })
  remove(@Param('id') id: string) {
    return this.produtosService.remove(id);
  }
}