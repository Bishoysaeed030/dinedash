import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrderServiceClient } from '../clients/order-service.client';
import { RestaurantServiceClient } from '../clients/restaurant-service.client';
import { TableServiceClient } from '../clients/table-service.client';
import { Reservation, ReservationSchema } from './reservation.schema';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
    ]),
  ],
  controllers: [ReservationsController],
  providers: [
    ReservationsService,
    RestaurantServiceClient,
    TableServiceClient,
    OrderServiceClient,
  ],
  exports: [ReservationsService],
})
export class ReservationsModule {}
