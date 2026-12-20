import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type PromotionDocument = HydratedDocument<Promotion>;
@Schema({ timestamps: true })
export class Promotion {
  @Prop({ required: true }) title!: string;
  @Prop({ required: true }) restaurantId!: string;
  @Prop({ required: true, min: 1, max: 100 }) discountPercent!: number;
  @Prop({ required: true }) startsAt!: Date;
  @Prop({ required: true }) endsAt!: Date;
  @Prop({ default: true }) isActive!: boolean;
}
export const PromotionSchema = SchemaFactory.createForClass(Promotion);
PromotionSchema.index({ restaurantId: 1, isActive: 1, startsAt: 1, endsAt: 1 });
