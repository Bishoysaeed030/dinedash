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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CouponsService } from './coupons.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { ValidateCouponDto } from './dto/validate-coupon.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { UppercaseCodePipe } from '../common/pipes/uppercase-code.pipe';
import { ParsePaginationPipe } from '../common/pipes/parse-pagination.pipe';
import type { PromotionPagination } from '../common/pipes/parse-pagination.pipe';
import type { AuthenticatedUser } from '../common/auth/authenticated-user';

@ApiTags('Coupons')
@Controller()
export class CouponsController {
  constructor(private coupons: CouponsService) {}
  @Post('coupons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  create(
    @Body(new UppercaseCodePipe()) dto: CreateCouponDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.coupons.create(dto, user.sub);
  }
  @Get('coupons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  findAll(@Query(new ParsePaginationPipe()) pagination: PromotionPagination) {
    return this.coupons.findAll(pagination.page, pagination.limit);
  }
  @Patch('coupons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body(new UppercaseCodePipe()) dto: Partial<CreateCouponDto>,
  ) {
    return this.coupons.update(id, dto);
  }
  @Delete('coupons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.coupons.remove(id);
  }
  @Post('coupons/validate') @UseGuards(JwtAuthGuard) @ApiBearerAuth() validate(
    @Body(new UppercaseCodePipe()) dto: ValidateCouponDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.coupons.validate(
      dto.code,
      dto.restaurantId,
      dto.subtotal,
      user.sub,
    );
  }
  @Get('coupons/available') @UseGuards(JwtAuthGuard) @ApiBearerAuth() available(
    @Query('restaurantId') restaurantId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.coupons.available(restaurantId, user.sub);
  }
}
