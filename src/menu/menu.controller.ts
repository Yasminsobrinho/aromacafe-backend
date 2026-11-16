import { Controller, Get, Param, Query } from '@nestjs/common';
import { MenuItemDto } from './dto/menu-item.dto';
import { MenuQueryDto } from './dto/menu-query.dto';
import { MenuService } from './menu.service';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get()
  findAll(@Query() query: MenuQueryDto): MenuItemDto[] {
    return this.menuService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string): MenuItemDto {
    return this.menuService.findOne(id);
  }
}
