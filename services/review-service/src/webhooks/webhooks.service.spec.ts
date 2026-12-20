import { BadRequestException } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { WebhookEventDto } from './dto/webhook-event.dto';

type EventRecord = {
  _id: string;
  eventId: string;
  type: string;
  payload: WebhookEventDto;
  status: 'received' | 'processing' | 'processed' | 'failed';
  attempts: number;
  error?: string | null;
};

function createEventStore() {
  const records = new Map<string, EventRecord>();
  let nextId = 0;
  const model = {
    findOneAndUpdate: jest.fn((filter: any, update: any, options: any) => ({
      exec: async () => {
        if (options.upsert) {
          const current = records.get(filter.eventId);
          if (current) return current;
          const inserted: EventRecord = {
            _id: String(++nextId),
            ...update.$setOnInsert,
          };
          records.set(inserted.eventId, inserted);
          return inserted;
        }
        const record = [...records.values()].find(
          (item) => item._id === String(filter._id),
        );
        if (!record || !filter.status.$in.includes(record.status)) return null;
        Object.assign(record, update.$set);
        record.attempts += update.$inc.attempts;
        return record;
      },
    })),
    updateOne: jest.fn((filter: any, update: any) => ({
      exec: async () => {
        const record = [...records.values()].find(
          (item) => item._id === String(filter._id),
        );
        if (record) Object.assign(record, update.$set);
        return { modifiedCount: record ? 1 : 0 };
      },
    })),
  };
  return { model, records };
}

function event(id = 'evt-review-1'): WebhookEventDto {
  return {
    id,
    type: 'order.completed',
    createdAt: new Date().toISOString(),
    source: 'order-service',
    data: {
      orderId: 'order-1',
      userId: 'user-1',
      restaurantId: 'restaurant-1',
    },
  };
}

describe('Review WebhooksService', () => {
  it('processes concurrent duplicate events once and acknowledges the duplicate', async () => {
    const store = createEventStore();
    const markEligible = jest.fn().mockResolvedValue(undefined);
    const service = new WebhooksService(
      store.model as any,
      {} as any,
      { markEligible } as any,
    );

    const results = await Promise.all([
      service.handle('evt-review-1', event(), 'orders'),
      service.handle('evt-review-1', event(), 'orders'),
    ]);

    expect(markEligible).toHaveBeenCalledTimes(1);
    expect(results.filter((result) => result.duplicate)).toHaveLength(1);
    expect([...store.records.values()][0]).toMatchObject({
      status: 'processed',
      attempts: 1,
    });
  });

  it('retries a failed action and then marks the event processed', async () => {
    const store = createEventStore();
    const markEligible = jest
      .fn()
      .mockRejectedValueOnce(new Error('temporary database outage'))
      .mockResolvedValueOnce(undefined);
    const service = new WebhooksService(
      store.model as any,
      {} as any,
      { markEligible } as any,
    );

    await expect(
      service.handle('evt-review-1', event(), 'orders'),
    ).rejects.toThrow('temporary database outage');
    expect([...store.records.values()][0]).toMatchObject({
      status: 'failed',
      attempts: 1,
    });
    await expect(
      service.handle('evt-review-1', event(), 'orders'),
    ).resolves.toEqual({ duplicate: false });
    expect(markEligible).toHaveBeenCalledTimes(2);
    expect([...store.records.values()][0]).toMatchObject({
      status: 'processed',
      attempts: 2,
      error: null,
    });
  });

  it('rejects a header ID that does not match the envelope ID', async () => {
    const store = createEventStore();
    const service = new WebhooksService(
      store.model as any,
      {} as any,
      { markEligible: jest.fn() } as any,
    );

    await expect(
      service.handle('evt-other', event(), 'orders'),
    ).rejects.toThrow(BadRequestException);
    expect(store.model.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('acknowledges a Mongo duplicate-key race as a duplicate', async () => {
    const store = createEventStore();
    store.model.findOneAndUpdate.mockImplementationOnce(() => ({
      exec: async () => {
        throw { code: 11000 };
      },
    }));
    const markEligible = jest.fn();
    const service = new WebhooksService(
      store.model as any,
      {} as any,
      { markEligible } as any,
    );

    await expect(
      service.handle('evt-review-1', event(), 'orders'),
    ).resolves.toEqual({ duplicate: true });
    expect(markEligible).not.toHaveBeenCalled();
  });

  it('rejects event data missing required completion fields', async () => {
    const store = createEventStore();
    const service = new WebhooksService(
      store.model as any,
      {} as any,
      { markEligible: jest.fn() } as any,
    );
    const invalidEvent = { ...event(), data: { orderId: 'order-1' } };

    await expect(
      service.handle(invalidEvent.id, invalidEvent, 'orders'),
    ).rejects.toThrow(BadRequestException);
    expect(store.model.findOneAndUpdate).not.toHaveBeenCalled();
  });
});
