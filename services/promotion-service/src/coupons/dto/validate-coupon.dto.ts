import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min } from 'class-validator';

export class ValidateCouponDto {
  @ApiProperty() @IsString() code!: string;
  @ApiProperty() @IsString() restaurantId!: string;
  @ApiProperty() @IsNumber() @Min(0) subtotal!: number;
}
