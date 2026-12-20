import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Restaurant, RestaurantDocument } from './restaurant.schema';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';

@Injectable()
export class RestaurantsService {
  constructor(@InjectModel(Restaurant.name) private model: Model<RestaurantDocument>) {}

  create(dto: CreateRestaurantDto) { return this.model.create(dto); }

  // `since` (ISO date) powers HTTP short polling: client sends the last timestamp it saw
  // and only gets restaurants changed after it.
  findAll(since?: string, cuisine?: string) {
    const filter: Record<string, any> = {};
    if (since) filter.updatedAt = { $gt: new Date(since) };
    if (cuisine) filter.cuisine = cuisine;
    return this.model.find(filter).sort({ updatedAt: -1 }).exec();
  }

  async findOne(id: string) {
    const r = await this.model.findById(id).exec();
    if (!r) throw new NotFoundException('Restaurant not found');
    return r;
  }

  async update(id: string, dto: UpdateRestaurantDto) {
    const r = await this.model.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!r) throw new NotFoundException('Restaurant not found');
    return r;
  }

  async remove(id: string) {
    const r = await this.model.findByIdAndDelete(id).exec();
    if (!r) throw new NotFoundException('Restaurant not found');
    return { deleted: true, id };
  }
}
