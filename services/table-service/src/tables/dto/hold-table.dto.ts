import { IsOptional, IsString, Length } from 'class-validator';

export class HoldTableDto {
  @IsString()
  @Length(6, 40)
  reservationId: string;

  @IsOptional()
  @IsString()
  @Length(0, 120)
  note?: string;
}
