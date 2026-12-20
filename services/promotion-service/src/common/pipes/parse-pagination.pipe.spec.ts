import { BadRequestException } from '@nestjs/common';
import { ParsePaginationPipe } from './parse-pagination.pipe';

describe('ParsePaginationPipe', () => {
  const pipe = new ParsePaginationPipe();

  it('normalizes valid pagination', () => {
    expect(pipe.transform({ page: '2', limit: '10' })).toEqual({
      page: 2,
      limit: 10,
    });
  });

  it('rejects invalid page values', () => {
    expect(() => pipe.transform({ page: '0', limit: '20' })).toThrow(
      BadRequestException,
    );
  });

  it('rejects limits above 100', () => {
    expect(() => pipe.transform({ page: '1', limit: '101' })).toThrow(
      BadRequestException,
    );
  });
});
