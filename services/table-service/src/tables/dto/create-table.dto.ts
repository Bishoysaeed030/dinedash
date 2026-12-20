import { IsIn, IsInt, IsString, Length, Max, Min } from 'class-validator';
import { TABLE_LOCATIONS } from '../table.schema';

export class CreateTableDto {
  @IsString()
  @Length(6, 40)
  restaurantId: string;

  @IsInt()
  @Min(1)
  @Max(500)
  tableNumber: number;

  @IsInt()
  @Min(1)
  @Max(20)
  capacity: number;

  @IsIn(TABLE_LOCATIONS as unknown as string[])
  location: string;
}
