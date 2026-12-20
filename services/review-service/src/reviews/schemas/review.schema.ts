import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type ReviewDocument = HydratedDocument<Review>;
@Schema({ timestamps: true })
export class Review {
  @Prop({ required: true }) userId!: string;
  @Prop({ required: true }) userName!: string;
  @Prop({ required: true, index: true }) restaurantId!: string;
  @Prop({ type: String, default: null }) orderId!: string | null;
  @Prop({ required: true, min: 1, max: 5 }) rating!: number;
  @Prop({ default: '' }) title!: string;
  @Prop({ default: '' }) comment!: string;
  @Prop({ default: false }) isVerifiedPurchase!: boolean;
  @Prop({ enum: ['visible', 'hidden'], default: 'visible' }) status!:
    'visible' | 'hidden';
}
export const ReviewSchema = SchemaFactory.createForClass(Review);
ReviewSchema.index(
  { userId: 1, orderId: 1 },
  { unique: true, partialFilterExpression: { orderId: { $type: 'string' } } },
);
ReviewSchema.index({ restaurantId: 1, status: 1 });
