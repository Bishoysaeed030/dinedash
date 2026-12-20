import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Redemption } from './schemas/redemption.schema';
import { ParsePaginationPipe } from '../common/pipes/parse-pagination.pipe';
import type { PromotionPagination } from '../common/pipes/parse-pagination.pipe';

@ApiTags('Redemptions')
@Controller('admin/redemptions')
export class RedemptionsController {
  constructor(@InjectModel(Redemption.name) private model: Model<Redemption>) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async findAll(
    @Query(new ParsePaginationPipe()) pagination: PromotionPagination,
  ) {
    const filter = {};
    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((pagination.page - 1) * pagination.limit)
        .limit(pagination.limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return {
      items,
      total,
      page: pagination.page,
      limit: pagination.limit,
      pages: Math.ceil(total / pagination.limit),
    };
  }
}
