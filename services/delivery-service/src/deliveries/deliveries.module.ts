import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  Delivery,
  DeliverySchema,
} from './schemas/delivery.schema';

import { DeliveriesController } from './deliveries.controller';
import { DeliveriesService } from './deliveries.service';
import { DeliveryEventsService } from './delivery-events.service';

import { DriversClientModule } from '../drivers-client/drivers-client.module';
import { OrdersClientModule } from '../orders-client/orders-client.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Delivery.name,
        schema: DeliverySchema,
      },
    ]),
    DriversClientModule,
    OrdersClientModule,
    CommonModule,
  ],
  controllers: [DeliveriesController],
  providers: [DeliveriesService, DeliveryEventsService],
  exports: [DeliveriesService],
})
export class DeliveriesModule {}
