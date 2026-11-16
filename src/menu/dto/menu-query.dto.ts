import type { MenuCategory } from './menu-item.dto';

export class MenuQueryDto {
  categoria?: MenuCategory;
  busca?: string;
}
