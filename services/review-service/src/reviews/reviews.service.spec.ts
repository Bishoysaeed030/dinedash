import { ReviewsService } from './reviews.service';

describe('ReviewsService summary', () => {
  it('calculates an average and rating distribution', async () => {
    const reviews: any = {
      aggregate: async () => [
        { _id: 5, count: 2 },
        { _id: 4, count: 1 },
      ],
    };
    const service = new ReviewsService(
      reviews,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { getOrThrow: () => 'secret', get: () => undefined } as any,
    );
    await expect(service.summary('restaurant-1')).resolves.toEqual({
      average: 4.67,
      count: 3,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 },
    });
  });

  it('creates an eligibility record once for repeated completion events', async () => {
    const records = new Map<string, Record<string, unknown>>();
    const eligible: any = {
      updateOne: jest.fn((filter, update) => ({
        exec: async () => {
          const key = `${filter.userId}:${filter.orderId}`;
          if (!records.has(key)) records.set(key, update.$setOnInsert);
          return { upsertedCount: records.has(key) ? 1 : 0 };
        },
      })),
    };
    const service = new ReviewsService(
      {} as any,
      eligible,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await Promise.all([
      service.markEligible('user-1', 'restaurant-1', 'order-1'),
      service.markEligible('user-1', 'restaurant-1', 'order-1'),
    ]);

    expect(eligible.updateOne).toHaveBeenCalledTimes(2);
    expect(records.size).toBe(1);
  });
});
