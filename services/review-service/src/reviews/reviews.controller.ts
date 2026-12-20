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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewStatusDto } from './dto/review-status.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { ParsePaginationPipe } from '../common/pipes/parse-pagination.pipe';
import type { ReviewPagination } from '../common/pipes/parse-pagination.pipe';
import type { AuthenticatedUser } from '../common/auth/authenticated-user';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private reviews: ReviewsService) {}
  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth() create(
    @Body() dto: CreateReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviews.create(dto, user);
  }
  @Get() find(
    @Query('restaurantId') restaurantId: string,
    @Query(new ParsePaginationPipe()) pagination: ReviewPagination,
  ) {
    return this.reviews.find(
      restaurantId,
      pagination.page,
      pagination.limit,
      pagination.sort,
    );
  }
  @Get('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth() mine(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviews.findMine(user.sub);
  }
  @Get('eligible/me') @UseGuards(JwtAuthGuard) @ApiBearerAuth() eligible(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviews.findEligible(user.sub);
  }
  @Get('restaurant/:restaurantId/summary') summary(
    @Param('restaurantId') restaurantId: string,
  ) {
    return this.reviews.summary(restaurantId);
  }
  @Get(':id') findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.reviews.findOne(id);
  }
  @Patch(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth() update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviews.update(id, dto, user);
  }
  @Delete(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth() remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reviews.remove(id, user);
  }
}

@ApiTags('Review Moderation')
@Controller('admin/reviews')
export class ReviewAdminController {
  constructor(private reviews: ReviewsService) {}
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  status(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ReviewStatusDto,
  ) {
    return this.reviews.setStatus(id, dto.status);
  }
}
