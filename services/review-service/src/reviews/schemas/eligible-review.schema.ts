import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type EligibleReviewDocument = HydratedDocument<EligibleReview>;
@Schema({ timestamps: true })
export class EligibleReview {
  @Prop({ required: true }) userId!: string;
  @Prop({ required: true }) restaurantId!: string;
  @Prop({ required: true }) orderId!: string;
  @Prop({ default: false }) used!: boolean;
}
export const EligibleReviewSchema =
  SchemaFactory.createForClass(EligibleReview);
EligibleReviewSchema.index({ userId: 1, orderId: 1 }, { unique: true });
