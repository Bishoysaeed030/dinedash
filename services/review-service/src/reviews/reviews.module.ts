import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { ReviewsController, ReviewAdminController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { Review, ReviewSchema } from './schemas/review.schema';
import {
  EligibleReview,
  EligibleReviewSchema,
} from './schemas/eligible-review.schema';
import { OrderClient } from '../clients/order.client';
import {
  WebhookDelivery,
  WebhookDeliverySchema,
} from '../webhooks/schemas/webhook-delivery.schema';
@Module({
  imports: [
    HttpModule.register({ timeout: 4000 }),
    MongooseModule.forFeature([
      { name: Review.name, schema: ReviewSchema },
      { name: EligibleReview.name, schema: EligibleReviewSchema },
      { name: WebhookDelivery.name, schema: WebhookDeliverySchema },
    ]),
  ],
  controllers: [ReviewsController, ReviewAdminController],
  providers: [ReviewsService, OrderClient],
  exports: [ReviewsService],
})
export class ReviewsModule {}
