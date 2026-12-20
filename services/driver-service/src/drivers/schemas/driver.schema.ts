import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DriverDocument = HydratedDocument<Driver>;

@Schema({ timestamps: true })
export class Driver {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, trim: true })
  phone: string;

  @Prop({ required: true, trim: true })
  vehicleType: string;

  @Prop({ required: true, trim: true })
  vehicleNumber: string;

  @Prop({ default: true })
  isAvailable: boolean;

  @Prop({ type: String, default: null })
  currentDeliveryId: string | null;

  @Prop({ type: String, default: null })
  lastReleasedDeliveryId: string | null;
}

export const DriverSchema = SchemaFactory.createForClass(Driver);
