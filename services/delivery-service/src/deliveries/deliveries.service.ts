import {
  Injectable,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
  MessageEvent,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Observable } from 'rxjs';

import {
  Delivery,
  DeliveryDocument,
  DeliveryStatus,
} from './schemas/delivery.schema';

import { CreateDeliveryDto } from './dto/create-delivery.dto';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';
import { DriversClientService } from '../drivers-client/drivers-client.service';
import { DeliveryEventsService } from './delivery-events.service';
import { OrdersClientService } from '../orders-client/orders-client.service';

@Injectable()
export class DeliveriesService {
  constructor(
    @InjectModel(Delivery.name)
    private readonly deliveryModel: Model<DeliveryDocument>,
    private readonly driversClient: DriversClientService,
    private readonly deliveryEvents: DeliveryEventsService,
    private readonly ordersClient: OrdersClientService,
  ) {}

  // Push to SSE subscribers and tell the Order Service (Member 3).
  private publishChange(delivery: DeliveryDocument): void {
    this.deliveryEvents.publish(delivery);
    void this.ordersClient.notifyDeliveryStatus(delivery);
  }

  async create(dto: CreateDeliveryDto): Promise<DeliveryDocument> {
    try {
      const delivery = new this.deliveryModel({
        ...dto,
        estimatedDeliveryTime: dto.estimatedDeliveryTime
          ? new Date(dto.estimatedDeliveryTime)
          : null,
      });

      const savedDelivery = await delivery.save();
      this.publishChange(savedDelivery);
      return savedDelivery;
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'A delivery already exists for this order',
        );
      }

      throw error;
    }
  }

  async findAll(): Promise<DeliveryDocument[]> {
    return this.deliveryModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<DeliveryDocument> {
    const delivery = await this.deliveryModel.findById(id).exec();

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    return delivery;
  }

  async findByOrderId(orderId: string): Promise<DeliveryDocument> {
    const delivery = await this.deliveryModel
      .findOne({ orderId })
      .exec();

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    return delivery;
  }

  watch(id: string): Observable<MessageEvent> {
    return new Observable<MessageEvent>((subscriber) => {
      // Subscribe first so an update cannot be missed while validating the ID.
      const subscription = this.deliveryEvents
        .stream(id)
        .subscribe(subscriber);

      // Send the current state first so a new client never starts blank.
      this.findOne(id)
        .then((delivery) =>
          subscriber.next({
            data: {
              event: 'delivery.snapshot',
              delivery: delivery.toObject(),
            },
          }),
        )
        .catch((error: unknown) => subscriber.error(error));

      return () => subscription.unsubscribe();
    });
  }

  async assignDriver(
    id: string,
    driverId: string,
  ): Promise<DeliveryDocument> {
    const delivery = await this.findOne(id);

    if (
      delivery.status !== DeliveryStatus.PENDING ||
      delivery.driverId !== null
    ) {
      throw new ConflictException(
        'Only a pending delivery without a driver can be assigned',
      );
    }

    await this.driversClient.assignDriver(driverId, id);

    try {
      const updatedDelivery = await this.deliveryModel
        .findOneAndUpdate(
          {
            _id: id,
            status: DeliveryStatus.PENDING,
            driverId: null,
          },
          {
            $set: {
              driverId,
              status: DeliveryStatus.ASSIGNED,
              assignedAt: new Date(),
            },
          },
          {
            new: true,
            runValidators: true,
          },
        )
        .exec();

      if (!updatedDelivery) {
        throw new ConflictException(
          'Delivery changed before driver assignment could be completed',
        );
      }

      this.publishChange(updatedDelivery);
      return updatedDelivery;
    } catch (error: unknown) {
      try {
        await this.driversClient.releaseDriver(driverId, id);
      } catch {
        throw new ServiceUnavailableException(
          'Delivery assignment failed and driver release also failed. Manual reconciliation is required.',
        );
      }

      throw error;
    }
  }

  // Complete a pending driver release safely.
  // The marker remains true if the Driver Service is unavailable,
  // allowing the same operation to be retried later.
  private async completePendingDriverRelease(
    delivery: DeliveryDocument,
  ): Promise<DeliveryDocument> {
    if (!delivery.driverReleasePending) {
      return delivery;
    }

    if (!delivery.driverId) {
      await this.deliveryModel.updateOne(
        { _id: delivery._id, driverReleasePending: true },
        { $set: { driverReleasePending: false } },
      ).exec();

      return this.findOne(delivery.id);
    }

    try {
      await this.driversClient.releaseDriver(
        delivery.driverId,
        delivery.id,
      );

      await this.deliveryModel.updateOne(
        { _id: delivery._id, driverReleasePending: true },
        { $set: { driverReleasePending: false } },
      ).exec();

      return this.findOne(delivery.id);
    } catch {
      throw new ServiceUnavailableException(
        'Delivery status was saved, but driver release is pending. Retry the same operation to complete driver release.',
      );
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateDeliveryStatusDto,
  ): Promise<DeliveryDocument> {
    const delivery = await this.findOne(id);

    // A repeated terminal request retries an incomplete driver release.
    if (
      delivery.status === dto.status &&
      (dto.status === DeliveryStatus.DELIVERED ||
        dto.status === DeliveryStatus.CANCELLED)
    ) {
      return this.completePendingDriverRelease(delivery);
    }

    if (dto.status === DeliveryStatus.ASSIGNED) {
      throw new ConflictException(
        'Use the assign-driver endpoint to assign a driver',
      );
    }

    if (dto.status === DeliveryStatus.CANCELLED) {
      throw new ConflictException(
        'Use the cancel endpoint to cancel a delivery',
      );
    }

    const allowedNextStatus: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
      [DeliveryStatus.ASSIGNED]: DeliveryStatus.PICKED_UP,
      [DeliveryStatus.PICKED_UP]: DeliveryStatus.ON_THE_WAY,
      [DeliveryStatus.ON_THE_WAY]: DeliveryStatus.DELIVERED,
    };

    if (allowedNextStatus[delivery.status] !== dto.status) {
      throw new ConflictException(
        `Invalid delivery status transition: ${delivery.status} -> ${dto.status}`,
      );
    }

    const now = new Date();

    const updateFields: Record<string, unknown> = {
      status: dto.status,
    };

    if (dto.notes !== undefined) {
      updateFields.notes = dto.notes;
    }

    if (dto.status === DeliveryStatus.PICKED_UP) {
      updateFields.pickedUpAt = now;
    }

    if (dto.status === DeliveryStatus.DELIVERED) {
      updateFields.deliveredAt = now;
      updateFields.driverReleasePending = delivery.driverId !== null;
    }

    const updatedDelivery = await this.deliveryModel
      .findOneAndUpdate(
        {
          _id: id,
          status: delivery.status,
        },
        { $set: updateFields },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    if (!updatedDelivery) {
      throw new ConflictException(
        'Delivery status changed concurrently. Please fetch the latest delivery status.',
      );
    }

    this.publishChange(updatedDelivery);

    if (dto.status === DeliveryStatus.DELIVERED) {
      return this.completePendingDriverRelease(updatedDelivery);
    }

    return updatedDelivery;
  }

  async cancel(id: string): Promise<DeliveryDocument> {
    const delivery = await this.findOne(id);

    if (delivery.status === DeliveryStatus.CANCELLED) {
      return this.completePendingDriverRelease(delivery);
    }

    if (
      delivery.status !== DeliveryStatus.PENDING &&
      delivery.status !== DeliveryStatus.ASSIGNED
    ) {
      throw new ConflictException(
        'Only pending or assigned deliveries can be cancelled',
      );
    }

    const updatedDelivery = await this.deliveryModel
      .findOneAndUpdate(
        {
          _id: id,
          status: delivery.status,
        },
        {
          $set: {
            status: DeliveryStatus.CANCELLED,
            driverReleasePending: delivery.driverId !== null,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    if (!updatedDelivery) {
      throw new ConflictException(
        'Delivery status changed concurrently. Please fetch the latest delivery status.',
      );
    }

    this.publishChange(updatedDelivery);
    return this.completePendingDriverRelease(updatedDelivery);
  }
}
