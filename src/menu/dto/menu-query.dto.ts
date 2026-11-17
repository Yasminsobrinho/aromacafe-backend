import { ApiPropertyOptional } from '@nestjs/swagger';
import type { MenuCategory } from './menu-item.dto';

export class MenuQueryDto {
  @ApiPropertyOptional({
    enum: ['salgados', 'doces', 'bebidas'],
    description: 'Filtra os itens por categoria.',
  })
  categoria?: MenuCategory;

  @ApiPropertyOptional({
    description: 'Busca por trecho no nome ou na descrição.',
    example: 'café',
  })
  busca?: string;
}
