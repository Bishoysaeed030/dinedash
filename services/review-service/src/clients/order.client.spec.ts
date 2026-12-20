import { ConfigService } from '@nestjs/config';
import { NEVER, of, throwError } from 'rxjs';
import { OrderClient } from './order.client';

describe('OrderClient', () => {
  const config = (values: Record<string, string>) =>
    ({ get: (key: string) => values[key] }) as unknown as ConfigService;

  it('returns a completed order in mock mode', async () => {
    const client = new OrderClient(
      {} as any,
      config({ MOCK_EXTERNAL_SERVICES: 'true' }),
    );
    await expect(client.getOrder('order-1')).resolves.toEqual({
      belongsToUser: true,
      completed: true,
      restaurantId: 'mock-restaurant',
    });
  });

  it('returns the documented external order shape', async () => {
    const http = {
      get: jest.fn(() =>
        of({
          data: {
            belongsToUser: true,
            completed: true,
            restaurantId: 'restaurant-1',
          },
        }),
      ),
    };
    const client = new OrderClient(
      http as any,
      config({ ORDER_SERVICE_URL: 'http://orders/api' }),
    );
    await expect(client.getOrder('order-1')).resolves.toEqual({
      belongsToUser: true,
      completed: true,
      restaurantId: 'restaurant-1',
    });
  });

  it('returns null for malformed responses and service errors', async () => {
    const malformedHttp = {
      get: jest.fn(() =>
        of({ data: { belongsToUser: 'yes', completed: true } }),
      ),
    };
    const malformedClient = new OrderClient(
      malformedHttp as any,
      config({ ORDER_SERVICE_URL: 'http://orders/api' }),
    );
    await expect(malformedClient.getOrder('order-1')).resolves.toBeNull();

    const failedHttp = {
      get: jest.fn(() => throwError(() => new Error('connection refused'))),
    };
    const failedClient = new OrderClient(
      failedHttp as any,
      config({ ORDER_SERVICE_URL: 'http://orders/api' }),
    );
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    await expect(failedClient.getOrder('order-1')).resolves.toBeNull();
    consoleError.mockRestore();
  });

  it('returns null after the configured timeout', async () => {
    jest.useFakeTimers();
    const http = { get: jest.fn(() => NEVER) };
    const client = new OrderClient(
      http as any,
      config({ ORDER_SERVICE_URL: 'http://orders/api' }),
    );
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const result = client.getOrder('order-1');
    await jest.advanceTimersByTimeAsync(3001);
    await expect(result).resolves.toBeNull();
    consoleError.mockRestore();
    jest.useRealTimers();
  });
});
