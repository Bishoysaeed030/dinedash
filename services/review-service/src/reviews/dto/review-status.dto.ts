import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
export class ReviewStatusDto {
  @ApiProperty({ enum: ['visible', 'hidden'] })
  @IsEnum(['visible', 'hidden'])
  status!: 'visible' | 'hidden';
}
