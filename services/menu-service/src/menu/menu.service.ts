import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MenuItem, MenuItemDocument } from './menu-item.schema';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';

@Injectable()
export class MenuService {
  constructor(@InjectModel(MenuItem.name) private model: Model<MenuItemDocument>) {}

  // Integration with Restaurant Service: make sure the restaurant exists before adding items.
  private async assertRestaurantExists(restaurantId: string) {
    const base = process.env.RESTAURANT_SERVICE_URL || 'http://localhost:3001';
    const res = await fetch(`${base}/restaurants/${restaurantId}`).catch(() => null);
    if (!res) throw new BadRequestException('Restaurant service unreachable');
    if (res.status === 404) throw new BadRequestException('Restaurant does not exist');
  }

  async create(dto: CreateMenuItemDto) {
    await this.assertRestaurantExists(dto.restaurantId);
    return this.model.create(dto);
  }

  findByRestaurant(restaurantId: string, since?: string, category?: string) {
    const filter: Record<string, any> = { restaurantId };
    if (since) filter.updatedAt = { $gt: new Date(since) };
    if (category) filter.category = category;
    return this.model.find(filter).sort({ category: 1, name: 1 }).exec();
  }

  async findOne(id: string) {
    const item = await this.model.findById(id).exec();
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  // Bulk lookup used by Cart/Order service (Member 3) to validate items and prices.
  findMany(ids: string[]) { return this.model.find({ _id: { $in: ids } }).exec(); }

  async update(id: string, dto: UpdateMenuItemDto) {
    const item = await this.model.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  async remove(id: string) {
    const item = await this.model.findByIdAndDelete(id).exec();
    if (!item) throw new NotFoundException('Menu item not found');
    return { deleted: true, id };
  }
}
