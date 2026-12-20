import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  CreatePromotionDto,
  UpdatePromotionDto,
} from './dto/create-promotion.dto';
import { Promotion, PromotionDocument } from './schemas/promotion.schema';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectModel(Promotion.name)
    private promotionModel: Model<PromotionDocument>,
  ) {}

  create(dto: CreatePromotionDto) {
    this.validateDates(dto.startsAt, dto.endsAt);
    return this.promotionModel.create(dto);
  }

  findActive(restaurantId?: string, page = 1, limit = 20) {
    const now = new Date();
    const filter = {
      isActive: true,
      startsAt: { $lte: now },
      endsAt: { $gte: now },
      ...(restaurantId ? { restaurantId } : {}),
    };
    return Promise.all([
      this.promotionModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.promotionModel.countDocuments(filter),
    ]).then(([items, total]) => ({
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    }));
  }

  async update(id: string, dto: UpdatePromotionDto) {
    const existing = await this.promotionModel.findById(id).exec();
    if (!existing) throw new NotFoundException('Promotion not found');
    const startsAt = dto.startsAt ?? existing.startsAt.toISOString();
    const endsAt = dto.endsAt ?? existing.endsAt.toISOString();
    this.validateDates(startsAt, endsAt);
    const promotion = await this.promotionModel
      .findByIdAndUpdate(id, dto, { new: true, runValidators: true })
      .exec();
    if (!promotion) throw new NotFoundException('Promotion not found');
    return promotion;
  }

  async remove(id: string) {
    const promotion = await this.promotionModel.findByIdAndDelete(id).exec();
    if (!promotion) throw new NotFoundException('Promotion not found');
    return { deleted: true };
  }

  private validateDates(startsAt: string | Date, endsAt: string | Date) {
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException(
        'Promotion dates must be valid ISO-8601 dates',
      );
    }
    if (end <= start)
      throw new BadRequestException(
        'Promotion end date must be after its start date',
      );
  }
}
