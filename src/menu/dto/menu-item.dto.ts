export type MenuCategory = 'salgados' | 'doces' | 'bebidas';

export class MenuItemDto {
  id!: string;
  categoria!: MenuCategory;
  nome!: string;
  descricao!: string;
  preco!: number;
  precoAntigo?: string;
  imagem!: string;
}
