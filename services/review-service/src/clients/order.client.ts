import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, timeout } from 'rxjs';
import { createHmac } from 'crypto';

export interface OrderLookupResult {
  belongsToUser: boolean;
  completed: boolean;
  restaurantId: string;
}

@Injectable()
export class OrderClient {
  constructor(
    private http: HttpService,
    private config: ConfigService,
  ) {}
  private serviceToken(): string {
    const secret = this.config.get<string>('JWT_SECRET');
    if (!secret) return '';
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const header = encode({ alg: 'HS256', typ: 'JWT' });
    const payload = encode({ sub: 'review-service', name: 'Review Service', email: 'review-service@internal.dinedash', role: 'service', iat: now, exp: now + 300 });
    const signature = createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url');
    return `${header}.${payload}.${signature}`;
  }

  async getOrder(orderId: string, userId: string): Promise<OrderLookupResult | null> {
    if (this.config.get('MOCK_EXTERNAL_SERVICES') === 'true') {
      return {
        belongsToUser: true,
        completed: true,
        restaurantId: 'mock-restaurant',
      };
    }
    const baseUrl = this.config.get('ORDER_SERVICE_URL');
    if (!baseUrl) return null;
    try {
      const response = await firstValueFrom(
        this.http.get(`${baseUrl}/orders/${orderId}`, { headers: { Authorization: `Bearer ${this.serviceToken()}` } }).pipe(timeout(3000)),
      );
      const order: unknown = response.data;
      if (typeof order !== 'object' || order === null) return null;
      const data = order as Record<string, unknown>;
      if (
        typeof data.userId !== 'string' ||
        typeof data.status !== 'string' ||
        typeof data.restaurantId !== 'string' ||
        !data.restaurantId
      ) return null;
      return {
        belongsToUser: data.userId === userId,
        completed: data.status === 'completed',
        restaurantId: data.restaurantId,
      };
    } catch (error) {
      console.error(
        `OrderClient failed for ${orderId}:`,
        (error as Error).message,
      );
      return null;
    }
  }
}
