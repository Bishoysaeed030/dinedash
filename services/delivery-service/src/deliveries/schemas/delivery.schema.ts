import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DeliveryDocument = HydratedDocument<Delivery>;

export enum DeliveryStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  PICKED_UP = 'picked_up',
  ON_THE_WAY = 'on_the_way',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true })
export class Delivery {
  @Prop({
    required: true,
    unique: true,
    trim: true,
    index: true,
  })
  orderId: string;

  @Prop({ required: true, trim: true })
  customerId: string;

  @Prop({ required: true, trim: true })
  customerName: string;

  @Prop({ required: true, trim: true })
  customerPhone: string;

  @Prop({ required: true, trim: true })
  deliveryAddress: string;

  @Prop({ type: String, default: null })
  driverId: string | null;

  @Prop({
    type: String,
    enum: DeliveryStatus,
    default: DeliveryStatus.PENDING,
    index: true,
  })
  status: DeliveryStatus;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  deliveryFee: number;

  @Prop({ type: Date, default: null })
  estimatedDeliveryTime: Date | null;

  @Prop({ type: Date, default: null })
  pickedUpAt: Date | null;

  @Prop({ type: Date, default: null })
  deliveredAt: Date | null;

  @Prop({ type: Date, default: null })
  assignedAt: Date | null;

  @Prop({ type: String, default: '', trim: true })
  notes: string;

  @Prop({ type: Boolean, default: false })
  driverReleasePending: boolean;
}

export const DeliverySchema = SchemaFactory.createForClass(Delivery);
