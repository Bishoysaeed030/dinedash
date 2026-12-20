import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TableDocument = HydratedDocument<RestaurantTable>;

export const TABLE_STATUSES = ['free', 'reserved', 'occupied'] as const;
export const TABLE_LOCATIONS = ['indoor', 'outdoor', 'window', 'rooftop'] as const;

@Schema({ timestamps: true, collection: 'tables' })
export class RestaurantTable {
  @Prop({ required: true, index: true })
  restaurantId: string;

  @Prop({ required: true, min: 1 })
  tableNumber: number;

  @Prop({ required: true, min: 1, max: 20 })
  capacity: number;

  @Prop({ required: true, enum: TABLE_LOCATIONS, default: 'indoor' })
  location: string;

  @Prop({ required: true, enum: TABLE_STATUSES, default: 'free', index: true })
  status: string;

  // Set while a reservation holds this table.
  @Prop({ default: null })
  currentReservationId: string | null;

  // Bumped on every change. The long-polling endpoint compares it so it knows
  // whether anything actually moved.
  @Prop({ default: 0 })
  version: number;
}

export const RestaurantTableSchema =
  SchemaFactory.createForClass(RestaurantTable);

// A restaurant cannot have two tables with the same number.
RestaurantTableSchema.index({ restaurantId: 1, tableNumber: 1 }, { unique: true });
