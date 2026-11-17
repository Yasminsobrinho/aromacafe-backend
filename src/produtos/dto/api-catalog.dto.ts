import { ApiProperty } from '@nestjs/swagger';
import { MenuItemDto } from '../../menu/dto/menu-item.dto';

export class CatalogListResponseDto {
  @ApiProperty({ example: 9 })
  total!: number;

  @ApiProperty({ type: [MenuItemDto] })
  data!: MenuItemDto[];
}

export class DrinkItemDto {
  @ApiProperty({ example: 'espresso' })
  id!: string;

  @ApiProperty({ example: 'Espresso' })
  name!: string;

  @ApiProperty({ enum: ['hot', 'cold'], example: 'hot' })
  type!: 'hot' | 'cold';

  @ApiProperty({ example: 2.5 })
  price!: number;

  @ApiProperty({ example: 'Café espresso intenso e preparado na hora.' })
  description!: string;

  @ApiProperty({ example: 'cafepreto.jpg' })
  image!: string;
}

export class DrinkListResponseDto {
  @ApiProperty({ example: 7 })
  total!: number;

  @ApiProperty({ type: [DrinkItemDto] })
  data!: DrinkItemDto[];
}

export class HttpErrorDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'Categoria de menu inválida.' })
  message!: string;

  @ApiProperty({ example: 'Bad Request' })
  error!: string;
}
