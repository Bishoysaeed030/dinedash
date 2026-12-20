import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type CouponDocument = HydratedDocument<Coupon>;
@Schema({ timestamps: true })
export class Coupon {
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  code!: string;
  @Prop({ default: '' }) description!: string;
  @Prop({ required: true, enum: ['percentage', 'fixed'] }) type!:
    'percentage' | 'fixed';
  @Prop({ required: true, min: 0 }) value!: number;
  @Prop({ default: 0 }) minOrderAmount!: number;
  @Prop({ default: 0 }) maxDiscountAmount!: number;
  @Prop({ type: String, default: null }) restaurantId!: string | null;
  @Prop({ required: true }) startsAt!: Date;
  @Prop({ required: true }) expiresAt!: Date;
  @Prop({ default: 0 }) usageLimit!: number;
  @Prop({ default: 0 }) perUserLimit!: number;
  @Prop({ default: 0 }) usedCount!: number;
  @Prop({ default: true }) isActive!: boolean;
  @Prop({ required: true }) createdBy!: string;
}
export const CouponSchema = SchemaFactory.createForClass(Coupon);
CouponSchema.index({ restaurantId: 1, isActive: 1 });
