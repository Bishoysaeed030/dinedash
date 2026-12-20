import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly service: RestaurantsService) {}

  @Get() findAll(@Query('since') since?: string, @Query('cuisine') cuisine?: string) {
    return this.service.findAll(since, cuisine);
  }

  @Get(':id') findOne(@Param('id', ParseObjectIdPipe) id: string) { return this.service.findOne(id); }

  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  create(@Body() dto: CreateRestaurantDto) { return this.service.create(dto); }

  @Patch(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateRestaurantDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  remove(@Param('id', ParseObjectIdPipe) id: string) { return this.service.remove(id); }
}
