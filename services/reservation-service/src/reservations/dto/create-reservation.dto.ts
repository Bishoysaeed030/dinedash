import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateReservationDto {
  @IsString()
  @Length(6, 40)
  restaurantId: string;

  @IsString()
  @Length(2, 80)
  customerName: string;

  @IsString()
  @Matches(/^[0-9+\-\s]{8,20}$/, { message: 'customerPhone must be a number' })
  customerPhone: string;

  @IsInt()
  @Min(1)
  @Max(30)
  partySize: number;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'time must be HH:mm' })
  time: string;

  @IsOptional()
  @IsString()
  @Length(6, 40)
  tableId?: string;

  @IsOptional()
  @IsString()
  @Length(6, 40)
  orderId?: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  note?: string;
}
