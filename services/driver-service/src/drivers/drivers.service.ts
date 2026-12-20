import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Driver, DriverDocument } from './schemas/driver.schema';

@Injectable()
export class DriversService {
  constructor(
    @InjectModel(Driver.name)
    private driverModel: Model<DriverDocument>,
  ) {}

  async create(driverData: Partial<Driver>): Promise<DriverDocument> {
    const newDriver = new this.driverModel(driverData);
    return newDriver.save();
  }

  async findAll(): Promise<DriverDocument[]> {
    return this.driverModel.find().exec();
  }

  async findAvailable(): Promise<DriverDocument[]> {
    return this.driverModel
      .find({ isAvailable: true, currentDeliveryId: null })
      .exec();
  }

  async findOne(id: string): Promise<DriverDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid driver ID');
    }

    const driver = await this.driverModel.findById(id).exec();

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async update(
    id: string,
    updateData: Partial<Driver>,
  ): Promise<DriverDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid driver ID');
    }

    const driver = await this.driverModel
      .findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      })
      .exec();

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async updateAvailability(
    id: string,
    isAvailable: boolean,
  ): Promise<DriverDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid driver ID');
    }

    const driver = await this.driverModel
      .findOneAndUpdate(
        isAvailable
          ? { _id: id, currentDeliveryId: null }
          : { _id: id },
        { $set: { isAvailable } },
        { new: true, runValidators: true },
      )
      .exec();

    if (!driver) {
      const existingDriver = await this.driverModel.findById(id).exec();

      if (!existingDriver) {
        throw new NotFoundException('Driver not found');
      }

      throw new ConflictException(
        'Cannot make a driver available while a delivery is assigned',
      );
    }

    return driver;
  }

  async assignDelivery(
    id: string,
    deliveryId: string,
  ): Promise<DriverDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid driver ID');
    }

    const driver = await this.driverModel
      .findOneAndUpdate(
        {
          _id: id,
          isAvailable: true,
          currentDeliveryId: null,
        },
        {
          $set: {
            isAvailable: false,
            currentDeliveryId: deliveryId,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    if (!driver) {
      const existingDriver = await this.driverModel.findById(id).exec();

      if (!existingDriver) {
        throw new NotFoundException('Driver not found');
      }

      throw new ConflictException(
        'Driver is unavailable or already assigned to a delivery',
      );
    }

    return driver;
  }

  async releaseDelivery(
    id: string,
    deliveryId: string,
  ): Promise<DriverDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid driver ID');
    }

    // Normal release: only release this exact delivery.
    const driver = await this.driverModel
      .findOneAndUpdate(
        {
          _id: id,
          currentDeliveryId: deliveryId,
          isAvailable: false,
        },
        {
          $set: {
            isAvailable: true,
            currentDeliveryId: null,
            lastReleasedDeliveryId: deliveryId,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    if (driver) {
      return driver;
    }

    const existingDriver = await this.driverModel.findById(id).exec();

    if (!existingDriver) {
      throw new NotFoundException('Driver not found');
    }

    // Safe retry: the same delivery was already released.
    if (
      existingDriver.isAvailable === true &&
      existingDriver.currentDeliveryId === null &&
      existingDriver.lastReleasedDeliveryId === deliveryId
    ) {
      return existingDriver;
    }

    throw new ConflictException(
      'Driver is not assigned to this delivery or is assigned to another delivery',
    );
  }
}
