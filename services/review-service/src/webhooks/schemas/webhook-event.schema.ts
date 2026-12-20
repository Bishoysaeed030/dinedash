import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type WebhookEventDocument = HydratedDocument<WebhookEvent>;
@Schema({ timestamps: true, collection: 'webhook_events' })
export class WebhookEvent {
  @Prop({ required: true, unique: true }) eventId!: string;
  @Prop({ required: true }) type!: string;
  @Prop({ type: Object, required: true }) payload!: Record<string, unknown>;
  @Prop({
    enum: ['received', 'processing', 'processed', 'failed'],
    default: 'received',
  })
  status!: 'received' | 'processing' | 'processed' | 'failed';
  @Prop({ default: 0, min: 0 }) attempts!: number;
  @Prop() error?: string;
}
export const WebhookEventSchema = SchemaFactory.createForClass(WebhookEvent);
WebhookEventSchema.index({ eventId: 1 }, { unique: true });
