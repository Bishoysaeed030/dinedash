import { ConflictException } from '@nestjs/common';
import { CouponsService } from './coupons.service';

const now = Date.now();
const activeCoupon = (overrides: Record<string, unknown> = {}) => ({
  _id: 'coupon-1',
  code: 'SAVE',
  isActive: true,
  startsAt: new Date(now - 1000),
  expiresAt: new Date(now + 60_000),
  restaurantId: null,
  minOrderAmount: 0,
  usageLimit: 0,
  usedCount: 0,
  perUserLimit: 0,
  type: 'percentage',
  value: 10,
  maxDiscountAmount: 0,
  ...overrides,
});

function serviceFor(coupon: unknown, redemptionCount = 0) {
  const couponModel: any = {
    findOne: () => ({ exec: async () => coupon }),
    find: () => ({
      exec: async () => (Array.isArray(coupon) ? coupon : [coupon]),
    }),
  };
  const redemptionModel: any = {
    countDocuments: jest.fn().mockResolvedValue(redemptionCount),
  };
  return {
    service: new CouponsService(couponModel, redemptionModel),
    couponModel,
    redemptionModel,
  };
}

describe('CouponsService validation rules', () => {
  it.each([
    [
      'inactive',
      activeCoupon({ isActive: false }),
      50,
      undefined,
      'Coupon is inactive',
    ],
    [
      'expired',
      activeCoupon({ expiresAt: new Date(now - 1000) }),
      50,
      undefined,
      'Coupon is outside its valid date range',
    ],
    [
      'not started',
      activeCoupon({ startsAt: new Date(now + 60_000) }),
      50,
      undefined,
      'Coupon is outside its valid date range',
    ],
    [
      'restaurant mismatch',
      activeCoupon({ restaurantId: 'restaurant-2' }),
      50,
      undefined,
      'Coupon is not valid for this restaurant',
    ],
    [
      'minimum order',
      activeCoupon({ minOrderAmount: 75 }),
      50,
      undefined,
      'Minimum order amount not met',
    ],
    [
      'global usage limit',
      activeCoupon({ usageLimit: 2, usedCount: 2 }),
      50,
      undefined,
      'Coupon usage limit reached',
    ],
    [
      'per-user usage limit',
      activeCoupon({ perUserLimit: 1 }),
      50,
      1,
      'Per-user limit reached',
    ],
  ])(
    'rejects %s coupon use with a reason',
    async (_label, coupon, subtotal, redemptionCount, reason) => {
      const { service } = serviceFor(coupon, redemptionCount);
      const result = await service.validate(
        'SAVE',
        'restaurant-1',
        subtotal,
        redemptionCount === undefined ? undefined : 'user-1',
      );
      expect(result).toMatchObject({
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason,
      });
    },
  );

  it('calculates fixed and percentage discounts, caps them, and never exceeds subtotal', async () => {
    const percentage = serviceFor(
      activeCoupon({ value: 20, maxDiscountAmount: 5 }),
    ).service;
    await expect(
      percentage.validate('SAVE', 'restaurant-1', 100),
    ).resolves.toMatchObject({
      valid: true,
      discountAmount: 5,
      finalTotal: 95,
    });

    const fixed = serviceFor(
      activeCoupon({ type: 'fixed', value: 80 }),
    ).service;
    await expect(
      fixed.validate('SAVE', 'restaurant-1', 30),
    ).resolves.toMatchObject({
      valid: true,
      discountAmount: 30,
      finalTotal: 0,
    });
  });

  it('accepts global and matching restaurant coupons, and rejects other restaurants', async () => {
    const global = serviceFor(activeCoupon()).service;
    const specific = serviceFor(
      activeCoupon({ restaurantId: 'restaurant-1' }),
    ).service;
    const mismatch = serviceFor(
      activeCoupon({ restaurantId: 'restaurant-2' }),
    ).service;
    await expect(
      global.validate('SAVE', 'restaurant-1', 20),
    ).resolves.toMatchObject({ valid: true });
    await expect(
      specific.validate('SAVE', 'restaurant-1', 20),
    ).resolves.toMatchObject({ valid: true });
    await expect(
      mismatch.validate('SAVE', 'restaurant-1', 20),
    ).resolves.toMatchObject({ valid: false });
  });

  it('filters coupons already exhausted by the current user', async () => {
    const coupons = [
      activeCoupon({ code: 'USED', perUserLimit: 1 }),
      activeCoupon({ _id: 'coupon-2', code: 'AVAILABLE', perUserLimit: 2 }),
      activeCoupon({ _id: 'coupon-3', code: 'UNLIMITED', perUserLimit: 0 }),
    ];
    const { service, redemptionModel } = serviceFor(coupons);
    redemptionModel.countDocuments.mockImplementation(
      ({ couponCode, userId }: { couponCode: string; userId: string }) =>
        Promise.resolve(couponCode === 'USED' && userId === 'user-1' ? 1 : 0),
    );

    await expect(service.available('restaurant-1', 'user-1')).resolves.toEqual([
      coupons[1],
      coupons[2],
    ]);
  });

  it('rolls back an applied redemption once and decrements its coupon by identity', async () => {
    const redemption = {
      _id: 'redemption-1',
      couponId: 'coupon-1',
      couponCode: 'SAVE',
      status: 'applied',
    };
    const redemptionModel: any = {
      find: () => ({ exec: async () => [redemption] }),
      updateOne: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const couponModel: any = {
      updateOne: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const service = new CouponsService(couponModel, redemptionModel);

    await service.rollBack('order-1');

    expect(redemptionModel.updateOne).toHaveBeenCalledWith(
      { _id: 'redemption-1' },
      { $set: { status: 'rolled_back' } },
    );
    expect(couponModel.updateOne).toHaveBeenCalledWith(
      { _id: 'coupon-1', usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } },
    );
  });

  it('rejects a redemption when the global usage limit is atomically full', async () => {
    const coupon = activeCoupon({ usageLimit: 1 });
    const couponModel: any = {
      findOne: () => ({ exec: async () => coupon }),
      updateOne: () => ({ exec: async () => ({ modifiedCount: 0 }) }),
    };
    const redemptionModel: any = {
      findOneAndUpdate: () => ({
        exec: async () => ({
          lastErrorObject: { upserted: 'redemption-1' },
          value: { _id: 'redemption-1' },
        }),
      }),
      deleteOne: jest
        .fn()
        .mockReturnValue({ exec: async () => ({ deletedCount: 1 }) }),
    };
    const service = new CouponsService(couponModel, redemptionModel);

    await expect(
      service.applyRedemption('SAVE', 'user-1', 'order-1', 5),
    ).rejects.toThrow(ConflictException);
    expect(redemptionModel.deleteOne).toHaveBeenCalledWith({
      _id: 'redemption-1',
      status: 'applied',
    });
  });
});
