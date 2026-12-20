import {
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';

import { DeliveryStatus } from '../schemas/delivery.schema';

export class UpdateDeliveryStatusDto {
  @IsEnum(DeliveryStatus)
  status: DeliveryStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}