import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject, filter, map } from 'rxjs';
import { DeliveryDocument } from './schemas/delivery.schema';

interface DeliveryUpdate {
  deliveryId: string;
  message: MessageEvent;
}

@Injectable()
export class DeliveryEventsService {
  private readonly updates = new Subject<DeliveryUpdate>();

  publish(delivery: DeliveryDocument): void {
    this.updates.next({
      deliveryId: delivery.id,
      message: {
        data: {
          event: 'delivery.updated',
          delivery: delivery.toObject(),
        },
      },
    });
  }

  stream(deliveryId: string): Observable<MessageEvent> {
    return this.updates.asObservable().pipe(
      filter((update) => update.deliveryId === deliveryId),
      map((update) => update.message),
    );
  }
}
