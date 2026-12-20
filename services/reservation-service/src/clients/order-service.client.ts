import { Injectable, Logger } from '@nestjs/common';

/**
 * Integration with the Order Service (Member 3).
 *
 * A reservation may carry a pre-order: the guest picks the dishes in advance.
 * We only store the id, and we check with the Order Service that it is real.
 */
@Injectable()
export class OrderServiceClient {
  private readonly logger = new Logger(OrderServiceClient.name);
  private readonly baseUrl =
    process.env.ORDER_SERVICE_URL || 'http://127.0.0.1:3004';

  async exists(orderId: string): Promise<boolean | null> {
    try {
      const res = await fetch(`${this.baseUrl}/orders/${orderId}`, {
        headers: { accept: 'application/json', authorization: `Bearer ${process.env.SERVICE_TOKEN || ''}` },
        signal: AbortSignal.timeout(3000),
      });
      if (res.status === 404) return false;
      if (!res.ok) return null;
      return true;
    } catch (error) {
      this.logger.warn(`Order Service unreachable: ${error}`);
      return null;
    }
  }
}
