
import {
  IsString,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export class UpdateDriverDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  phone?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  vehicleType?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  vehicleNumber?: string;
}
