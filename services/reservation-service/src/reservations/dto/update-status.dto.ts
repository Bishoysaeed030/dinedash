import { IsIn, IsOptional, IsString } from 'class-validator';
import { RESERVATION_STATUSES } from '../reservation.schema';

export class UpdateReservationStatusDto {
  @IsIn(RESERVATION_STATUSES as unknown as string[])
  status: string;

  @IsOptional()
  @IsString()
  note?: string;
}
