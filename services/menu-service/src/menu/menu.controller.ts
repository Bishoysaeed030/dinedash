import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';

@Controller()
export class MenuController {
  constructor(private readonly service: MenuService) {}

  @Get('restaurants/:restaurantId/menu')
  byRestaurant(
    @Param('restaurantId', ParseObjectIdPipe) restaurantId: string,
    @Query('since') since?: string,
    @Query('category') category?: string,
  ) { return this.service.findByRestaurant(restaurantId, since, category); }

  // GET /menu-items/bulk?ids=a,b,c  (for the Cart/Order service)
  @Get('menu-items/bulk')
  bulk(@Query('ids') ids = '') {
    const list = ids.split(',').filter(Boolean);
    if (!list.length) throw new BadRequestException('ids query param is required');
    return this.service.findMany(list);
  }

  @Get('menu-items/:id') findOne(@Param('id', ParseObjectIdPipe) id: string) { return this.service.findOne(id); }

  @Post('menu-items') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  create(@Body() dto: CreateMenuItemDto) { return this.service.create(dto); }

  @Patch('menu-items/:id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateMenuItemDto) {
    return this.service.update(id, dto);
  }

  @Delete('menu-items/:id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  remove(@Param('id', ParseObjectIdPipe) id: string) { return this.service.remove(id); }
}
