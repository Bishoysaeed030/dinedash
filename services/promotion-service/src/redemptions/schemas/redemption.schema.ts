import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
export type RedemptionDocument = HydratedDocument<Redemption>;
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Redemption {
  @Prop({ type: Types.ObjectId, ref: 'Coupon', required: true })
  couponId!: Types.ObjectId;
  @Prop({ required: true, uppercase: true }) couponCode!: string;
  @Prop({ required: true }) userId!: string;
  @Prop({ required: true }) orderId!: string;
  @Prop({ required: true }) discountAmount!: number;
  @Prop({ enum: ['applied', 'rolled_back'], default: 'applied' }) status!:
    'applied' | 'rolled_back';
}
export const RedemptionSchema = SchemaFactory.createForClass(Redemption);
RedemptionSchema.index({ userId: 1, couponCode: 1 });
RedemptionSchema.index({ orderId: 1 });
RedemptionSchema.index(
  { couponId: 1, orderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      couponId: { $type: 'objectId' },
      orderId: { $type: 'string' },
    },
  },
);
