import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { ServiceKeyGuard } from '../common/service-key.guard';

describe('OrderController', () => {
  let controller: OrderController;
  const service = { createOrder: jest.fn(), updateOrderStatus: jest.fn(), getAllOrders: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard).useValue({ canActivate: () => true })
      .overrideGuard(ServiceKeyGuard).useValue({ canActivate: () => true })
      .compile();
    controller = module.get(OrderController);
  });

  it('should be defined', () => expect(controller).toBeDefined());

  it('uses the JWT user id, not the body user id, when creating an order', async () => {
    (service.createOrder as any).mockResolvedValue({ _id: 'o1' });
    await controller.createOrder({ userId: 'attacker', items: [], deliveryAddress: 'x' } as any, {
      user: { sub: 'u1', role: 'customer' },
      headers: { authorization: 'Bearer t' },
    });
    expect(service.createOrder).toHaveBeenCalledWith(expect.objectContaining({ userId: 'u1' }), 'Bearer t');
  });

  it('forbids customers from updating order status', () => {
    expect(() => controller.updateStatus('o1', { status: 'confirmed' } as any, { user: { role: 'customer' } })).toThrow(ForbiddenException);
  });

  it('lets an admin list all orders with an optional status filter', async () => {
    (service.getAllOrders as any).mockResolvedValue([{ _id: 'o1' }]);
    const res = await controller.getAllOrders('pending', { user: { role: 'admin' } });
    expect(service.getAllOrders).toHaveBeenCalledWith('pending');
    expect(res).toHaveLength(1);
  });

  it('forbids customers from listing all orders', () => {
    expect(() => controller.getAllOrders(undefined, { user: { role: 'customer' } })).toThrow(ForbiddenException);
  });
});
