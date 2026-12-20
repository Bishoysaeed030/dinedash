import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';

describe('CartController', () => {
  let controller: CartController;
  const service = { getCart: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CartController],
      providers: [{ provide: CartService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard).useValue({ canActivate: () => true })
      .compile();
    controller = module.get(CartController);
  });

  it('should be defined', () => expect(controller).toBeDefined());

  it('forbids reading another user\'s cart', () => {
    expect(() => controller.getCart('u2', { user: { sub: 'u1', role: 'customer' } })).toThrow(ForbiddenException);
  });

  it('lets a user read their own cart', () => {
    (service.getCart as any).mockReturnValue({ items: [] });
    expect(controller.getCart('u1', { user: { sub: 'u1', role: 'customer' } })).toEqual({ items: [] });
  });
});
