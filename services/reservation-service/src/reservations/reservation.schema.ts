import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReservationDocument = HydratedDocument<Reservation>;

export const RESERVATION_STATUSES = [
  'pending',
  'confirmed',
  'seated',
  'cancelled',
] as const;

@Schema({ timestamps: true, collection: 'reservations' })
export class Reservation {
  @Prop({ required: true, index: true })
  restaurantId: string;

  @Prop({ required: true, trim: true })
  customerName: string;

  @Prop({ required: true, match: /^[0-9+\-\s]{8,20}$/ })
  customerPhone: string;

  @Prop({ required: true, min: 1, max: 30 })
  partySize: number;

  /** Stored as YYYY-MM-DD so it sorts and compares cleanly. */
  @Prop({ required: true, index: true })
  date: string;

  /** HH:mm, 24-hour. */
  @Prop({ required: true })
  time: string;

  @Prop({
    required: true,
    enum: RESERVATION_STATUSES,
    default: 'pending',
    index: true,
  })
  status: string;

  @Prop({ default: null })
  tableId: string | null;

  /** Optional pre-order from the Order Service (teammate integration). */
  @Prop({ default: null })
  orderId: string | null;

  @Prop({ default: null })
  note: string | null;
}

export const ReservationSchema = SchemaFactory.createForClass(Reservation);

// One table cannot hold two active reservations for the same date and time.
ReservationSchema.index({ tableId: 1, date: 1, time: 1 });
