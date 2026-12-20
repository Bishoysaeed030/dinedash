import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { randomUUID, createHmac } from 'crypto';
import { Review, ReviewDocument } from './schemas/review.schema';
import {
  EligibleReview,
  EligibleReviewDocument,
} from './schemas/eligible-review.schema';
import { OrderClient } from '../clients/order.client';
import { WebhookDelivery } from '../webhooks/schemas/webhook-delivery.schema';
import { ReviewSort } from '../common/pipes/parse-pagination.pipe';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import type { AuthenticatedUser } from '../common/auth/authenticated-user';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private reviews: Model<ReviewDocument>,
    @InjectModel(EligibleReview.name)
    private eligible: Model<EligibleReviewDocument>,
    @InjectModel(WebhookDelivery.name)
    private deliveries: Model<WebhookDelivery>,
    private orderClient: OrderClient,
    private http: HttpService,
    private config: ConfigService,
  ) {}

  async create(dto: CreateReviewDto, user: AuthenticatedUser) {
    let isVerifiedPurchase = false;
    if (dto.orderId) {
      const eligibility = await this.eligible
        .findOne({ orderId: dto.orderId, userId: user.sub })
        .exec();
      if (eligibility?.used)
        throw new ConflictException('This order has already been reviewed');
      if (eligibility) {
        if (eligibility.restaurantId !== dto.restaurantId)
          throw new ForbiddenException(
            'Restaurant does not match the eligible order',
          );
      } else {
        const order = await this.orderClient.getOrder(dto.orderId, user.sub);
        if (!order || !order.completed || !order.belongsToUser)
          throw new ForbiddenException('This order is not eligible for review');
        if (order.restaurantId !== dto.restaurantId)
          throw new ForbiddenException('Restaurant does not match the order');
      }
      isVerifiedPurchase = true;
    }
    let review: ReviewDocument;
    try {
      review = await this.reviews.create({
        ...dto,
        userId: user.sub,
        userName: user.name ?? user.email ?? 'User',
        isVerifiedPurchase,
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('A review already exists for this order');
      }
      throw error;
    }
    if (dto.orderId)
      await this.eligible.updateOne(
        { orderId: dto.orderId, userId: user.sub },
        { $set: { used: true } },
      );
    await this.emitRestaurantWebhook('review.created', review);
    return review;
  }

  async find(
    restaurantId: string,
    page = 1,
    limit = 20,
    sort: ReviewSort = 'newest',
  ) {
    const sortMap: Record<ReviewSort, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      highest: { rating: -1 },
      lowest: { rating: 1 },
    };
    const filter: Record<string, unknown> = {
      status: 'visible',
      ...(restaurantId ? { restaurantId } : {}),
    };
    const [items, total] = await Promise.all([
      this.reviews
        .find(filter)
        .sort(sortMap[sort] ?? sortMap.newest)
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.reviews.countDocuments(filter),
    ]);
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }
  async findOne(id: string) {
    const review = await this.reviews
      .findOne({ _id: id, status: 'visible' })
      .exec();
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }
  async update(id: string, dto: UpdateReviewDto, user: AuthenticatedUser) {
    const review = await this.reviews.findById(id);
    if (!review) throw new NotFoundException('Review not found');
    if (review.userId !== user.sub)
      throw new ForbiddenException(
        'Only the review owner can edit this review',
      );
    const updated = await this.reviews.findByIdAndUpdate(id, dto, {
      new: true,
      runValidators: true,
    });
    if (!updated) throw new NotFoundException('Review not found');
    await this.emitRestaurantWebhook('review.updated', updated);
    return updated;
  }
  async remove(id: string, user: AuthenticatedUser) {
    const review = await this.reviews.findById(id);
    if (!review) throw new NotFoundException('Review not found');
    if (review.userId !== user.sub && user.role !== 'admin')
      throw new ForbiddenException(
        'Only the review owner or an admin can delete this review',
      );
    await this.reviews.findByIdAndDelete(id);
    await this.emitRestaurantWebhook('review.deleted', review);
    return { deleted: true };
  }
  async summary(restaurantId: string) {
    const rows = await this.reviews.aggregate([
      { $match: { restaurantId, status: 'visible' } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    const distribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    let count = 0,
      total = 0;
    for (const row of rows) {
      distribution[row._id] = row.count;
      count += row.count;
      total += row._id * row.count;
    }
    return {
      average: count ? Math.round((total / count) * 100) / 100 : 0,
      count,
      distribution,
    };
  }
  findMine(userId: string) {
    return this.reviews.find({ userId }).sort({ createdAt: -1 }).exec();
  }
  async setStatus(id: string, status: 'visible' | 'hidden') {
    const review = await this.reviews.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );
    if (!review) throw new NotFoundException('Review not found');
    await this.emitRestaurantWebhook(
      status === 'hidden' ? 'review.deleted' : 'review.updated',
      review,
    );
    return review;
  }
  async markEligible(userId: string, restaurantId: string, orderId: string) {
    if (!orderId) return;
    try {
      await this.eligible
        .updateOne(
          { userId, orderId },
          { $setOnInsert: { userId, restaurantId, orderId, used: false } },
          { upsert: true },
        )
        .exec();
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      )
        return;
      throw error;
    }
  }
  findEligible(userId: string) {
    return this.eligible
      .find({ userId, used: false })
      .sort({ createdAt: -1 })
      .exec();
  }

  private async emitRestaurantWebhook(
    type: 'review.created' | 'review.updated' | 'review.deleted',
    review: ReviewDocument,
  ) {
    const url = this.config.get<string>('RESTAURANT_SERVICE_WEBHOOK_URL');
    if (!url) return;
    const event = {
      id: randomUUID(),
      type,
      createdAt: new Date().toISOString(),
      source: 'review-service',
      data: {
        reviewId: String(review._id),
        restaurantId: review.restaurantId,
        rating: review.rating,
      },
    };
    const secret = this.config.getOrThrow<string>('WEBHOOK_SECRET');
    const body = JSON.stringify(event);
    const signature = createHmac('sha256', secret).update(body).digest('hex');
    let lastError = '';
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await firstValueFrom(
          this.http.post(url, event, {
            headers: {
              'X-DineDash-Signature': `sha256=${signature}`,
              'X-DineDash-Event-Id': event.id,
            },
            timeout: 4000,
          }),
        );
        await this.deliveries.create({
          eventId: event.id,
          type,
          url,
          status: 'success',
          attempts: attempt,
          responseStatus: response.status,
        });
        return;
      } catch (error: unknown) {
        lastError =
          error instanceof Error ? error.message : 'Webhook delivery failed';
        if (attempt < 3)
          await new Promise((resolve) =>
            setTimeout(resolve, 500 * 2 ** (attempt - 1)),
          );
      }
    }
    await this.deliveries.create({
      eventId: event.id,
      type,
      url,
      status: 'failed',
      attempts: 3,
      errorMessage: lastError,
    });
  }
}
