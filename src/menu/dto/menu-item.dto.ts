import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type MenuCategory = 'salgados' | 'doces' | 'bebidas';

export class MenuItemDto {
  @ApiProperty({ example: 'espresso' })
  id!: string;

  @ApiProperty({ enum: ['salgados', 'doces', 'bebidas'], example: 'bebidas' })
  categoria!: MenuCategory;

  @ApiProperty({ example: 'Espresso' })
  nome!: string;

  @ApiProperty({ example: 'Café espresso intenso e preparado na hora.' })
  descricao!: string;

  @ApiProperty({ example: 2.5, minimum: 0 })
  preco!: number;

  @ApiProperty({ example: 20, minimum: 0 })
  estoque!: number;

  @ApiProperty({ example: true })
  disponivel!: boolean;

  @ApiPropertyOptional({ example: '3.99' })
  precoAntigo?: string;

  @ApiProperty({ example: 'cafepreto.jpg' })
  imagem!: string;

  @ApiPropertyOptional({ enum: ['hot', 'cold'], example: 'hot' })
  tipo?: 'hot' | 'cold';
}
