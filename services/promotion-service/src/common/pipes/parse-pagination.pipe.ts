import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export interface PromotionPagination {
  page: number;
  limit: number;
}

@Injectable()
export class ParsePaginationPipe implements PipeTransform<
  unknown,
  PromotionPagination
> {
  transform(value: unknown): PromotionPagination {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException('Pagination query must be an object');
    }
    const query = value as Record<string, unknown>;
    const page = query.page === undefined ? 1 : Number(query.page);
    const limit = query.limit === undefined ? 20 : Number(query.limit);
    if (!Number.isInteger(page) || page < 1)
      throw new BadRequestException('page must be a positive integer');
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new BadRequestException('limit must be an integer from 1 to 100');
    return { page, limit };
  }
}
