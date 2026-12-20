import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * Query for the long-polling endpoint.
 *
 * since: the version the browser already has. The request is held open until a
 *        newer version exists, or until the timeout is reached.
 */
export class UpdatesQueryDto {
  @IsOptional()
  @IsString()
  restaurantId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  since?: number = 0;

  /** How long the server may hold the request, in seconds. Capped at 30. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  timeout?: number = 25;
}
