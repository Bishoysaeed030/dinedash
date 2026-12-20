import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export const REVIEW_SORTS = ['newest', 'oldest', 'highest', 'lowest'] as const;
export type ReviewSort = (typeof REVIEW_SORTS)[number];
export interface ReviewPagination {
  page: number;
  limit: number;
  sort: ReviewSort;
}

@Injectable()
export class ParsePaginationPipe implements PipeTransform<
  unknown,
  ReviewPagination
> {
  transform(value: unknown): ReviewPagination {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException('Pagination query must be an object');
    }
    const query = value as Record<string, unknown>;
    const page = query.page === undefined ? 1 : Number(query.page);
    const limit = query.limit === undefined ? 20 : Number(query.limit);
    const sort = query.sort === undefined ? 'newest' : query.sort;

    if (!Number.isInteger(page) || page < 1)
      throw new BadRequestException('page must be a positive integer');
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new BadRequestException('limit must be an integer from 1 to 100');
    if (
      typeof sort !== 'string' ||
      !REVIEW_SORTS.includes(sort as ReviewSort)
    ) {
      throw new BadRequestException(
        `sort must be one of: ${REVIEW_SORTS.join(', ')}`,
      );
    }

    return { page, limit, sort: sort as ReviewSort };
  }
}
