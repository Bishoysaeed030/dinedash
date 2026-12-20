import { BadRequestException } from '@nestjs/common';
import { ParsePaginationPipe } from './parse-pagination.pipe';

describe('ParsePaginationPipe', () => {
  const pipe = new ParsePaginationPipe();

  it('applies defaults and parses valid pagination', () => {
    expect(pipe.transform({ page: '2', limit: '25', sort: 'highest' })).toEqual(
      { page: 2, limit: 25, sort: 'highest' },
    );
    expect(pipe.transform({})).toEqual({ page: 1, limit: 20, sort: 'newest' });
  });

  it.each([
    [{ page: '0' }, 'page must be a positive integer'],
    [{ page: '-2' }, 'page must be a positive integer'],
    [{ limit: '101' }, 'limit must be an integer from 1 to 100'],
    [{ limit: '0' }, 'limit must be an integer from 1 to 100'],
    [{ page: '1.5' }, 'page must be a positive integer'],
    [
      { sort: 'random' },
      'sort must be one of: newest, oldest, highest, lowest',
    ],
  ])('rejects invalid query %o', (query, message) => {
    expect(() => pipe.transform(query)).toThrow(
      new BadRequestException(message),
    );
  });
});
