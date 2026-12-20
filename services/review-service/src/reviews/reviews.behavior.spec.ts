import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

function makeService(reviews: any, eligible: any = {}, orderClient: any = {}) {
  return new ReviewsService(
    reviews,
    eligible,
    {} as any,
    orderClient,
    {} as any,
    { get: () => undefined } as any,
  );
}

describe('ReviewsService behavior', () => {
  it('creates a review without an order and marks it unverified', async () => {
    const saved = {
      _id: 'review-1',
      userId: 'user-1',
      isVerifiedPurchase: false,
    };
    const reviews = { create: jest.fn().mockResolvedValue(saved) };
    const service = makeService(reviews);

    await expect(
      service.create(
        { restaurantId: 'restaurant-1', rating: 5 },
        { sub: 'user-1', name: 'User' },
      ),
    ).resolves.toBe(saved);
    expect(reviews.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', isVerifiedPurchase: false }),
    );
  });

  it('rejects a second review for an already-used eligible order', async () => {
    const eligible = {
      findOne: () => ({
        exec: async () => ({ used: true, restaurantId: 'restaurant-1' }),
      }),
    };
    const orderClient = { getOrder: jest.fn() };
    const reviews = { create: jest.fn() };
    const service = makeService(reviews, eligible, orderClient);

    await expect(
      service.create(
        { restaurantId: 'restaurant-1', orderId: 'order-1', rating: 5 },
        { sub: 'user-1' },
      ),
    ).rejects.toThrow(ConflictException);
    expect(orderClient.getOrder).not.toHaveBeenCalled();
    expect(reviews.create).not.toHaveBeenCalled();
  });

  it('maps a duplicate order index violation to a conflict', async () => {
    const eligible = { findOne: () => ({ exec: async () => null }) };
    const orderClient = {
      getOrder: jest.fn().mockResolvedValue({
        belongsToUser: true,
        completed: true,
        restaurantId: 'restaurant-1',
      }),
    };
    const reviews = { create: jest.fn().mockRejectedValue({ code: 11000 }) };
    const service = makeService(reviews, eligible, orderClient);

    await expect(
      service.create(
        { restaurantId: 'restaurant-1', orderId: 'order-1', rating: 5 },
        { sub: 'user-1' },
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('allows only the owner to update a review', async () => {
    const current = { userId: 'user-1' };
    const reviews = {
      findById: jest.fn().mockResolvedValue(current),
      findByIdAndUpdate: jest.fn().mockResolvedValue({ ...current, rating: 4 }),
    };
    const service = makeService(reviews);

    await expect(
      service.update(
        'review-1',
        { rating: 4 },
        { sub: 'user-1', role: 'user' },
      ),
    ).resolves.toMatchObject({ rating: 4 });
    await expect(
      service.update(
        'review-1',
        { rating: 3 },
        { sub: 'admin-1', role: 'admin' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('permits owner and admin deletion, but no unrelated user', async () => {
    const current = { userId: 'user-1' };
    const reviews = {
      findById: jest.fn().mockResolvedValue(current),
      findByIdAndDelete: jest.fn().mockResolvedValue(current),
    };
    const service = makeService(reviews);

    await expect(
      service.remove('review-1', { sub: 'user-1', role: 'user' }),
    ).resolves.toEqual({ deleted: true });
    await expect(
      service.remove('review-1', { sub: 'admin-1', role: 'admin' }),
    ).resolves.toEqual({ deleted: true });
    await expect(
      service.remove('review-1', { sub: 'other-user', role: 'user' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('filters public lists to visible reviews and applies pagination and sort', async () => {
    const query = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: async () => [{ rating: 5 }],
    };
    const reviews = {
      find: jest.fn(() => query),
      countDocuments: jest.fn().mockResolvedValue(1),
    };
    const service = makeService(reviews);

    const result = await service.find('restaurant-1', 2, 10, 'highest');

    expect(reviews.find).toHaveBeenCalledWith({
      status: 'visible',
      restaurantId: 'restaurant-1',
    });
    expect(query.sort).toHaveBeenCalledWith({ rating: -1 });
    expect(query.skip).toHaveBeenCalledWith(10);
    expect(query.limit).toHaveBeenCalledWith(10);
    expect(result).toMatchObject({
      total: 1,
      page: 2,
      limit: 10,
      items: [{ rating: 5 }],
    });
  });

  it('returns zeroed summary with no reviews and correct distribution for one review', async () => {
    const reviews = {
      aggregate: jest
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ _id: 3, count: 1 }]),
    };
    const service = makeService(reviews);

    await expect(service.summary('restaurant-1')).resolves.toEqual({
      average: 0,
      count: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
    await expect(service.summary('restaurant-1')).resolves.toEqual({
      average: 3,
      count: 1,
      distribution: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 0 },
    });
  });

  it('allows an admin to moderate review status', async () => {
    const reviews = {
      findByIdAndUpdate: jest
        .fn()
        .mockResolvedValue({ _id: 'review-1', status: 'hidden' }),
    };
    const service = makeService(reviews);

    await expect(
      service.setStatus('review-1', 'hidden'),
    ).resolves.toMatchObject({ status: 'hidden' });
  });
});
