import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { NotFoundException } from '@nestjs/common';
import { OrderService } from './order.service';
import { Order } from './order.schema';
import { OrderGateway } from './order.gateway';

const exec = (value: unknown) => ({ exec: () => Promise.resolve(value) });

describe('OrderService', () => {
  let service: OrderService;
  const model: any = { findByIdAndUpdate: jest.fn(), findOneAndUpdate: jest.fn() };
  const gateway = { sendOrderUpdate: jest.fn() };
  const http = { post: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: getModelToken(Order.name), useValue: model },
        { provide: HttpService, useValue: http },
        { provide: ConfigService, useValue: { get: () => undefined } },
        { provide: OrderGateway, useValue: gateway },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();
    service = module.get(OrderService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  it('throws NotFound when the order does not exist', async () => {
    model.findByIdAndUpdate.mockReturnValue(exec(null));
    await expect(
      service.updateDeliveryStatus('o1', { deliveryId: 'd1', status: 'assigned', driverId: 'x' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('completes the order automatically when the delivery is delivered', async () => {
    model.findByIdAndUpdate.mockReturnValue(exec({ _id: 'o1', status: 'ready' }));
    model.findOneAndUpdate.mockReturnValue(exec({ _id: 'o1', status: 'completed' }));
    const result: any = await service.updateDeliveryStatus('o1', { deliveryId: 'd1', status: 'delivered', driverId: 'x' });
    expect(result.status).toBe('completed');
    expect(gateway.sendOrderUpdate).toHaveBeenCalledWith('o1', expect.objectContaining({ status: 'completed' }));
  });

  it('does not complete the order for non-final delivery statuses', async () => {
    model.findByIdAndUpdate.mockReturnValue(exec({ _id: 'o1', status: 'ready' }));
    const result: any = await service.updateDeliveryStatus('o1', { deliveryId: 'd1', status: 'on_the_way', driverId: 'x' });
    expect(model.findOneAndUpdate).not.toHaveBeenCalled();
    expect(result.status).toBe('ready');
  });
});
