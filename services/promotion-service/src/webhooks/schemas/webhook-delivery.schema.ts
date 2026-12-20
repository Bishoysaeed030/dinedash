import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type WebhookDeliveryDocument = HydratedDocument<WebhookDelivery>;
@Schema({ timestamps: true, collection: 'webhook_deliveries' })
export class WebhookDelivery {
  @Prop({ required: true }) eventId!: string;
  @Prop({ required: true }) type!: string;
  @Prop({ required: true }) url!: string;
  @Prop({ enum: ['success', 'failed'], required: true }) status!:
    'success' | 'failed';
  @Prop({ default: 0 }) attempts!: number;
  @Prop() responseStatus?: number;
  @Prop() errorMessage?: string;
}
export const WebhookDeliverySchema =
  SchemaFactory.createForClass(WebhookDelivery);
WebhookDeliverySchema.index({ createdAt: -1 });
