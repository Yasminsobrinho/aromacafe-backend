import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MenuItemDto } from './dto/menu-item.dto';
import { MenuQueryDto } from './dto/menu-query.dto';

const MENU_CATEGORIES = ['salgados', 'doces', 'bebidas'] as const;

@Injectable()
export class MenuService {
  private readonly items: MenuItemDto[] = [];

  findAll(query: MenuQueryDto = {}): MenuItemDto[] {
    if (query.categoria && !MENU_CATEGORIES.includes(query.categoria)) {
      throw new BadRequestException('Categoria de menu inválida.');
    }

    const searchTerm = query.busca?.trim().toLocaleLowerCase('pt-BR');

    return this.items.filter((item) => {
      const matchesCategory = !query.categoria || item.categoria === query.categoria;
      const searchableText = `${item.nome} ${item.descricao}`.toLocaleLowerCase('pt-BR');
      const matchesSearch = !searchTerm || searchableText.includes(searchTerm);

      return matchesCategory && matchesSearch;
    });
  }

  findOne(id: string): MenuItemDto {
    const item = this.items.find((menuItem) => menuItem.id === id);

    if (!item) {
      throw new NotFoundException(`Item de menu com id "${id}" não encontrado.`);
    }

    return item;
  }
}
