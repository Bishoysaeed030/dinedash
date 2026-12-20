import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OrderServiceClient } from '../clients/order-service.client';
import { RestaurantServiceClient } from '../clients/restaurant-service.client';
import { TableServiceClient } from '../clients/table-service.client';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { QueryReservationsDto } from './dto/query-reservations.dto';
import { Reservation, ReservationDocument } from './reservation.schema';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<ReservationDocument>,
    private readonly restaurants: RestaurantServiceClient,
    private readonly tables: TableServiceClient,
    private readonly orders: OrderServiceClient,
  ) {}

  async create(dto: CreateReservationDto) {
    // 1. The restaurant must exist (Restaurant Service).
    const restaurantExists = await this.restaurants.exists(dto.restaurantId);
    if (restaurantExists === false) {
      throw new BadRequestException(
        `Restaurant ${dto.restaurantId} does not exist`,
      );
    }

    // 2. An optional pre-order must exist (Order Service - teammate).
    if (dto.orderId) {
      const orderExists = await this.orders.exists(dto.orderId);
      if (orderExists === false) {
        throw new BadRequestException(
          `Pre-order ${dto.orderId} does not exist in the Order Service`,
        );
      }
    }

    // 3. The same table cannot be booked twice for the same slot.
    if (dto.tableId) {
      const clash = await this.reservationModel.findOne({
        tableId: dto.tableId,
        date: dto.date,
        time: dto.time,
        status: { $in: ['pending', 'confirmed', 'seated'] },
      });
      if (clash) {
        throw new ConflictException(
          'That table is already booked for this date and time',
        );
      }
    }

    const reservation = await this.reservationModel.create({
      ...dto,
      status: 'pending',
    });

    // 4. Hold the table so the availability page updates immediately.
    if (dto.tableId) {
      const held = await this.tables.hold(dto.tableId, reservation.id);

      if (!held.ok) {
        // Do not leave a reservation pointing at a table we do not hold.
        await reservation.deleteOne();

        if (held.status === 401 || held.status === 403) {
          throw new BadRequestException(
            'The Reservation Service is not allowed to hold tables. Set SERVICE_TOKEN in this service\'s .env to a valid admin token (see scripts/make-service-token.js).',
          );
        }
        if (held.status === 0) {
          throw new BadRequestException(
            'The Table Service could not be reached, so the table was not held. Check TABLE_SERVICE_URL.',
          );
        }
        throw new ConflictException(
          'That table was taken a moment ago. Please pick another one.',
        );
      }
    }

    return reservation;
  }

  async findAll(query: QueryReservationsDto) {
    const filter: Record<string, any> = {};
    if (query.restaurantId) filter.restaurantId = query.restaurantId;
    if (query.status) filter.status = query.status;
    if (query.date) filter.date = query.date;

    const limit = query.limit ?? 50;
    const page = query.page ?? 0;

    const [items, total] = await Promise.all([
      this.reservationModel
        .find(filter)
        .sort({ date: 1, time: 1 })
        .skip(page * limit)
        .limit(limit)
        .lean(),
      this.reservationModel.countDocuments(filter),
    ]);

    return { total, page, limit, items };
  }

  async findOne(id: string) {
    const reservation = await this.reservationModel.findById(id).lean();
    if (!reservation) throw new NotFoundException(`Reservation ${id} not found`);
    return reservation;
  }

  /**
   * Confirming, seating or cancelling a reservation.
   * Cancelling frees the table, which the availability page picks up through
   * the Table Service's long polling.
   */
  async updateStatus(id: string, status: string, note?: string) {
    const reservation = await this.reservationModel.findById(id);
    if (!reservation) throw new NotFoundException(`Reservation ${id} not found`);

    if (reservation.status === 'cancelled') {
      throw new BadRequestException('This reservation is already cancelled');
    }
    if (status === reservation.status) {
      throw new BadRequestException(`Reservation is already "${status}"`);
    }

    reservation.status = status;
    if (note) reservation.note = note;
    await reservation.save();

    if (status === 'cancelled' && reservation.tableId) {
      await this.tables.release(reservation.tableId);
    }

    return reservation;
  }

  async remove(id: string) {
    const reservation = await this.reservationModel.findById(id);
    if (!reservation) throw new NotFoundException(`Reservation ${id} not found`);

    if (reservation.tableId && reservation.status !== 'cancelled') {
      await this.tables.release(reservation.tableId);
    }
    await reservation.deleteOne();
    return { deleted: true, id };
  }
}
