import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { DeliveryDocument } from '../deliveries/schemas/delivery.schema';

/**
 * Integration with Member 3 (Order Service).
 * Whenever a delivery changes, the Order Service is told so the customer's
 * order shows the live delivery state.
 *
 * Contract agreed with Member 3:
 *   PATCH {ORDER_SERVICE_URL}/orders/:orderId/delivery-status
 *   header  x-service-key: <SERVICE_API_KEY>
 *   body    { deliveryId, status, driverId }
 *
 * Best effort: a failure is logged and never blocks the delivery flow.
 */
@Injectable()
export class OrdersClientService {
  private readonly logger = new Logger(OrdersClientService.name);

  constructor(private readonly http: HttpService) {}

  async notifyDeliveryStatus(delivery: DeliveryDocument): Promise<void> {
    try {
      await firstValueFrom(
        this.http.patch(
          `/orders/${encodeURIComponent(delivery.orderId)}/delivery-status`,
          {
            deliveryId: delivery.id,
            status: delivery.status,
            driverId: delivery.driverId,
          },
        ),
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(
        `Could not notify Order Service for order ${delivery.orderId}: ${message}`,
      );
    }
  }
}
