import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { PromotionsService } from './promotions.service';

describe('PromotionsService', () => {
  it('rejects an invalid date range', async () => {
    const model: any = { create: jest.fn() };
    const service = new PromotionsService(model);
    expect(() =>
      service.create({
        title: 'Bad range',
        restaurantId: 'restaurant-1',
        discountPercent: 10,
        startsAt: '2027-01-02T00:00:00.000Z',
        endsAt: '2027-01-01T00:00:00.000Z',
      }),
    ).toThrow(BadRequestException);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('validates required fields and percentage range on the create DTO', async () => {
    const dto = plainToInstance(CreatePromotionDto, {
      title: 'Bad percent',
      restaurantId: 'restaurant-1',
      discountPercent: 120,
      startsAt: '2027-01-01T00:00:00.000Z',
      endsAt: '2027-01-02T00:00:00.000Z',
    });
    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'discountPercent')).toBe(
      true,
    );
  });
});
