import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  WebhookEvent,
  WebhookEventDocument,
} from './schemas/webhook-event.schema';
import {
  WebhookDelivery,
  WebhookDeliveryDocument,
} from './schemas/webhook-delivery.schema';
import { ReviewsService } from '../reviews/reviews.service';
import {
  WebhookEventDto,
  validateReviewWebhookData,
} from './dto/webhook-event.dto';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Webhook processing failed';
}

@Injectable()
export class WebhooksService {
  constructor(
    @InjectModel(WebhookEvent.name) private events: Model<WebhookEventDocument>,
    @InjectModel(WebhookDelivery.name)
    private deliveries: Model<WebhookDeliveryDocument>,
    private reviews: ReviewsService,
  ) {}
  async handle(
    eventId: string,
    event: WebhookEventDto,
    channel: 'orders' | 'deliveries',
  ) {
    if (eventId !== event.id)
      throw new BadRequestException(
        'X-DineDash-Event-Id must match the event envelope id',
      );
    await validateReviewWebhookData(event, channel);

    let record: WebhookEventDocument | null;
    try {
      record = await this.events
        .findOneAndUpdate(
          { eventId },
          {
            $setOnInsert: {
              eventId,
              type: event.type,
              payload: event,
              status: 'received',
              attempts: 0,
            },
          },
          { upsert: true, new: true },
        )
        .exec();
    } catch (error) {
      if (isDuplicateKeyError(error)) return { duplicate: true };
      throw error;
    }
    if (!record)
      throw new InternalServerErrorException('Unable to persist webhook event');

    const claimed = await this.events
      .findOneAndUpdate(
        { _id: record._id, status: { $in: ['received', 'failed'] } },
        { $set: { status: 'processing', error: null }, $inc: { attempts: 1 } },
        { new: true },
      )
      .exec();
    if (!claimed) return { duplicate: true };

    try {
      const data = event.data;
      if (
        event.type === 'order.completed' ||
        event.type === 'delivery.delivered'
      ) {
        await this.reviews.markEligible(
          String(data.userId),
          String(data.restaurantId),
          String(data.orderId),
        );
      }
      await this.events
        .updateOne(
          { _id: claimed._id },
          { $set: { status: 'processed', error: null } },
        )
        .exec();
      return { duplicate: false };
    } catch (error) {
      await this.events
        .updateOne(
          { _id: claimed._id },
          { $set: { status: 'failed', error: errorMessage(error) } },
        )
        .exec();
      throw error;
    }
  }
  findDeliveries() {
    return this.deliveries.find().sort({ createdAt: -1 }).limit(500).exec();
  }
}
