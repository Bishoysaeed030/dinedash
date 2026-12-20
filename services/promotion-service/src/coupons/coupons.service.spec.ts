import { CouponsService } from './coupons.service';

describe('CouponsService validation', () => {
  it('caps percentage discount and never exceeds subtotal', async () => {
    const couponModel: any = {
      findOne: () => ({
        exec: async () => ({
          code: 'SAVE20',
          isActive: true,
          startsAt: new Date(Date.now() - 1000),
          expiresAt: new Date(Date.now() + 1000),
          restaurantId: null,
          minOrderAmount: 10,
          usageLimit: 0,
          usedCount: 0,
          perUserLimit: 0,
          type: 'percentage',
          value: 20,
          maxDiscountAmount: 5,
        }),
      }),
    };
    const service = new CouponsService(couponModel, {
      countDocuments: async () => 0,
    } as any);
    await expect(
      service.validate('SAVE20', 'restaurant-1', 100),
    ).resolves.toMatchObject({
      valid: true,
      discountAmount: 5,
      finalTotal: 95,
    });
  });

  it('increments usage only when the coupon/order redemption upsert inserted a record', async () => {
    const coupon = { _id: 'coupon-1', code: 'WELCOME10', usageLimit: 10 };
    const couponModel: any = {
      findOne: () => ({ exec: async () => coupon }),
      updateOne: jest.fn(() => ({ exec: async () => ({ modifiedCount: 1 }) })),
    };
    const redemptionModel: any = {
      findOneAndUpdate: jest
        .fn()
        .mockReturnValueOnce({
          exec: async () => ({
            lastErrorObject: { upserted: 'redemption-1' },
            value: { _id: 'redemption-1' },
          }),
        })
        .mockReturnValueOnce({
          exec: async () => ({
            lastErrorObject: { updatedExisting: true },
            value: { _id: 'redemption-1' },
          }),
        }),
    };
    const service = new CouponsService(couponModel, redemptionModel);

    await service.applyRedemption('WELCOME10', 'user-1', 'order-1', 5);
    await service.applyRedemption('WELCOME10', 'user-1', 'order-1', 5);

    expect(redemptionModel.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(couponModel.updateOne).toHaveBeenCalledTimes(1);
    expect(couponModel.updateOne.mock.calls[0][0]).toMatchObject({
      usedCount: { $lt: 10 },
    });
  });
});
