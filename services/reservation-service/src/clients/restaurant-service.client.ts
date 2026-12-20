import { Injectable, Logger } from '@nestjs/common';

/** Checks a restaurant exists before a reservation is accepted. */
@Injectable()
export class RestaurantServiceClient {
  private readonly logger = new Logger(RestaurantServiceClient.name);
  private readonly baseUrl =
    process.env.RESTAURANT_SERVICE_URL || 'http://127.0.0.1:3001';

  async exists(restaurantId: string): Promise<boolean | null> {
    try {
      const res = await fetch(`${this.baseUrl}/restaurants/${restaurantId}`, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(3000),
      });
      if (res.status === 404) return false;
      if (!res.ok) return null;
      return true;
    } catch (error) {
      this.logger.warn(`Restaurant Service unreachable: ${error}`);
      return null;
    }
  }
}
