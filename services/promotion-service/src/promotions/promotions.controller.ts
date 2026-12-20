import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PromotionsService } from './promotions.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import {
  CreatePromotionDto,
  UpdatePromotionDto,
} from './dto/create-promotion.dto';
import { ParsePaginationPipe } from '../common/pipes/parse-pagination.pipe';
import type { PromotionPagination } from '../common/pipes/parse-pagination.pipe';
@ApiTags('Promotions')
@Controller('promotions')
export class PromotionsController {
  constructor(private promotions: PromotionsService) {}
  @Get() find(
    @Query('restaurantId') restaurantId: string | undefined,
    @Query(new ParsePaginationPipe()) pagination: PromotionPagination,
  ) {
    return this.promotions.findActive(
      restaurantId,
      pagination.page,
      pagination.limit,
    );
  }
  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') create(
    @Body() dto: CreatePromotionDto,
  ) {
    return this.promotions.create(dto);
  }
  @Patch(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdatePromotionDto,
  ) {
    return this.promotions.update(id, dto);
  }
  @Delete(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') remove(
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.promotions.remove(id);
  }
}
