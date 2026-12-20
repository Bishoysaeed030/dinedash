import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Coupon, CouponDocument } from './schemas/coupon.schema';
import { Redemption } from '../redemptions/schemas/redemption.schema';
import { CreateCouponDto } from './dto/create-coupon.dto';

@Injectable()
export class CouponsService {
  constructor(
    @InjectModel(Coupon.name) private couponModel: Model<CouponDocument>,
    @InjectModel(Redemption.name) private redemptionModel: Model<Redemption>,
  ) {}

  async create(dto: CreateCouponDto, userId: string) {
    this.validateCouponValue(dto);
    this.validateCouponDates(dto.startsAt, dto.expiresAt);
    const code = dto.code.trim().toUpperCase();
    return this.couponModel.create({
      ...dto,
      code,
      restaurantId: dto.restaurantId ?? null,
      createdBy: userId,
    });
  }
  async findAll(page = 1, limit = 20) {
    const filter = {};
    const [items, total] = await Promise.all([
      this.couponModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.couponModel.countDocuments(filter),
    ]);
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }
  async update(id: string, dto: Partial<CreateCouponDto>) {
    const coupon = await this.couponModel.findById(id).exec();
    if (!coupon) throw new NotFoundException('Coupon not found');
    const merged = {
      ...coupon.toObject(),
      ...dto,
    } as Partial<CreateCouponDto> & {
      startsAt: string | Date;
      expiresAt: string | Date;
    };
    this.validateCouponValue(merged);
    this.validateCouponDates(merged.startsAt, merged.expiresAt);
    const updated = await this.couponModel.findByIdAndUpdate(
      id,
      dto.code ? { ...dto, code: dto.code.toUpperCase() } : dto,
      { new: true, runValidators: true },
    );
    if (!updated) throw new NotFoundException('Coupon not found');
    return updated;
  }
  async remove(id: string) {
    const coupon = await this.couponModel.findByIdAndDelete(id);
    if (!coupon) throw new NotFoundException('Coupon not found');
    return { deleted: true };
  }

  async validate(
    code: string,
    restaurantId: string,
    subtotal: number,
    userId?: string,
  ) {
    const coupon = await this.couponModel
      .findOne({ code: code.trim().toUpperCase() })
      .exec();
    if (!coupon)
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason: 'Coupon not found',
      };
    const now = new Date();
    if (!coupon.isActive)
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason: 'Coupon is inactive',
      };
    if (now < coupon.startsAt || now > coupon.expiresAt)
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason: 'Coupon is outside its valid date range',
      };
    if (coupon.restaurantId && coupon.restaurantId !== restaurantId)
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason: 'Coupon is not valid for this restaurant',
      };
    if (subtotal < coupon.minOrderAmount)
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason: 'Minimum order amount not met',
      };
    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit)
      return {
        valid: false,
        discountAmount: 0,
        finalTotal: subtotal,
        reason: 'Coupon usage limit reached',
      };
    if (userId && coupon.perUserLimit > 0) {
      const count = await this.redemptionModel.countDocuments({
        couponCode: coupon.code,
        userId,
        status: 'applied',
      });
      if (count >= coupon.perUserLimit)
        return {
          valid: false,
          discountAmount: 0,
          finalTotal: subtotal,
          reason: 'Per-user limit reached',
        };
    }
    let discount =
      coupon.type === 'percentage'
        ? (subtotal * coupon.value) / 100
        : coupon.value;
    if (coupon.maxDiscountAmount > 0)
      discount = Math.min(discount, coupon.maxDiscountAmount);
    discount = Math.min(discount, subtotal);
    discount = Math.round(discount * 100) / 100;
    return {
      valid: true,
      discountAmount: discount,
      finalTotal: Math.round((subtotal - discount) * 100) / 100,
    };
  }

  async available(restaurantId: string, userId: string) {
    const now = new Date();
    const restaurantFilter = restaurantId
      ? [{ restaurantId: null }, { restaurantId }]
      : [{ restaurantId: null }];
    const coupons = await this.couponModel
      .find({
        isActive: true,
        startsAt: { $lte: now },
        expiresAt: { $gte: now },
        $or: restaurantFilter,
        $expr: {
          $or: [
            { $eq: ['$usageLimit', 0] },
            { $lt: ['$usedCount', '$usageLimit'] },
          ],
        },
      })
      .exec();
    const eligible = await Promise.all(
      coupons.map(async (coupon) => {
        if (coupon.perUserLimit <= 0) return true;
        const count = await this.redemptionModel.countDocuments({
          couponCode: coupon.code,
          userId,
          status: 'applied',
        });
        return count < coupon.perUserLimit;
      }),
    );
    return coupons.filter((_coupon, index) => eligible[index]);
  }

  async applyRedemption(
    code: string,
    userId: string,
    orderId: string,
    discountAmount: number,
  ) {
    const coupon = await this.couponModel
      .findOne({ code: code.toUpperCase() })
      .exec();
    if (!coupon)
      throw new NotFoundException(
        'Coupon not found while recording redemption',
      );
    if (coupon.perUserLimit > 0) {
      const count = await this.redemptionModel.countDocuments({
        couponId: coupon._id,
        userId,
        status: 'applied',
      });
      if (count >= coupon.perUserLimit)
        throw new ConflictException('Coupon per-user limit reached');
    }

    const result = await this.redemptionModel
      .findOneAndUpdate(
        { couponId: coupon._id, orderId },
        {
          $setOnInsert: {
            couponId: coupon._id,
            couponCode: coupon.code,
            userId,
            orderId,
            discountAmount,
            status: 'applied',
          },
        },
        { upsert: true, new: true, includeResultMetadata: true },
      )
      .exec();

    if (!result.lastErrorObject?.upserted) return;

    const usageFilter =
      coupon.usageLimit > 0
        ? { _id: coupon._id, usedCount: { $lt: coupon.usageLimit } }
        : { _id: coupon._id };
    const increment = await this.couponModel
      .updateOne(usageFilter, { $inc: { usedCount: 1 } })
      .exec();
    if (increment.modifiedCount !== 1) {
      await this.redemptionModel
        .deleteOne({ _id: result.value?._id, status: 'applied' })
        .exec();
      throw new ConflictException(
        'Coupon usage limit reached while recording redemption',
      );
    }
  }
  async rollBack(orderId: string) {
    const redemptions = await this.redemptionModel
      .find({ orderId, status: 'applied' })
      .exec();
    for (const redemption of redemptions) {
      await this.redemptionModel.updateOne(
        { _id: redemption._id },
        { $set: { status: 'rolled_back' } },
      );
      const couponFilter = redemption.couponId
        ? { _id: redemption.couponId, usedCount: { $gt: 0 } }
        : { code: redemption.couponCode, usedCount: { $gt: 0 } };
      await this.couponModel.updateOne(couponFilter, {
        $inc: { usedCount: -1 },
      });
    }
  }

  private validateCouponDates(
    startsAt: string | Date,
    expiresAt: string | Date,
  ) {
    const start = new Date(startsAt);
    const end = new Date(expiresAt);
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      throw new BadRequestException(
        'Coupon expiration must be after its start date',
      );
    }
  }
  private validateCouponValue(dto: Partial<CreateCouponDto>) {
    if (
      dto.type === 'percentage' &&
      dto.value !== undefined &&
      (dto.value <= 0 || dto.value > 100)
    ) {
      throw new BadRequestException(
        'Percentage coupon value must be between 1 and 100',
      );
    }
    if (dto.type === 'fixed' && dto.value !== undefined && dto.value < 0) {
      throw new BadRequestException('Fixed coupon value cannot be negative');
    }
  }
}
