import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { WebhookSignatureGuard } from './webhook-signature.guard';

describe('Review WebhookSignatureGuard', () => {
  const guard = new WebhookSignatureGuard({
    getOrThrow: () => 'test-secret',
  } as unknown as ConfigService);

  it('accepts a signature computed from the exact raw request bytes', () => {
    const rawBody = Buffer.from('{"type":"order.completed"}', 'utf8');
    const signature = createHmac('sha256', 'test-secret')
      .update(rawBody)
      .digest('hex');
    const context: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          rawBody,
          headers: {
            'x-dinedash-event-id': 'evt-1',
            'x-dinedash-signature': `sha256=${signature}`,
          },
        }),
      }),
    };

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects a signature made for different raw bytes', () => {
    const rawBody = Buffer.from('{ "type": "order.completed" }', 'utf8');
    const otherBody = Buffer.from('{"type":"order.completed"}', 'utf8');
    const signature = createHmac('sha256', 'test-secret')
      .update(otherBody)
      .digest('hex');
    const context: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          rawBody,
          headers: {
            'x-dinedash-event-id': 'evt-1',
            'x-dinedash-signature': signature,
          },
        }),
      }),
    };

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
