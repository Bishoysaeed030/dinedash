
import { IsNotEmpty, IsString } from 'class-validator';

export class DriverDeliveryDto {
  @IsString()
  @IsNotEmpty()
  deliveryId: string;
}
