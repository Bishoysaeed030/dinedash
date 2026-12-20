import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreatePromotionDto {
  @ApiProperty({ example: 'Lunch Special' })
  @IsString()
  title!: string;

  @ApiProperty({ example: 'restaurant-001' })
  @IsString()
  restaurantId!: string;

  @ApiProperty({ minimum: 1, maximum: 100, example: 15 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  discountPercent!: number;

  @ApiProperty({ example: '2026-12-18T12:00:00.000Z' })
  @IsDateString()
  startsAt!: string;

  @ApiProperty({ example: '2027-01-18T12:00:00.000Z' })
  @IsDateString()
  endsAt!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePromotionDto extends PartialType(CreatePromotionDto) {}
