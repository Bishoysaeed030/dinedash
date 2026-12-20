import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class CreateRestaurantDto {
  @IsString() @IsNotEmpty() name: string;
  @IsString() @IsNotEmpty() cuisine: string;
  @IsString() @IsNotEmpty() address: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsUrl() imageUrl?: string;
  @IsOptional() @IsString() openingHours?: string;
  @IsOptional() @IsBoolean() isOpen?: boolean;
}
