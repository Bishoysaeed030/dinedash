import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type RestaurantDocument = HydratedDocument<Restaurant>;

@Schema({ timestamps: true })
export class Restaurant {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true }) cuisine: string;
  @Prop({ required: true }) address: string;
  @Prop() phone?: string;
  @Prop() imageUrl?: string;
  @Prop({ default: '09:00-23:00' }) openingHours: string;
  @Prop({ default: true }) isOpen: boolean;
}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);
