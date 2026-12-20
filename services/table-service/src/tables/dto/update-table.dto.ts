import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsOptional } from 'class-validator';
import { TABLE_STATUSES } from '../table.schema';
import { CreateTableDto } from './create-table.dto';

export class UpdateTableDto extends PartialType(CreateTableDto) {
  @IsOptional()
  @IsIn(TABLE_STATUSES as unknown as string[])
  status?: string;
}
