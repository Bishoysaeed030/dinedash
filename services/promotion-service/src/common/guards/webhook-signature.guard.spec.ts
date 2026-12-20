import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { WebhookSignatureGuard } from './webhook-signature.guard';

describe('WebhookSignatureGuard', () => {
  it('accepts a valid HMAC and rejects an invalid signature', () => {
    const guard = new WebhookSignatureGuard({
      getOrThrow: () => 'test-secret',
    } as unknown as ConfigService);
    const body = { type: 'order.created' };
    const signature = createHmac('sha256', 'test-secret')
      .update(JSON.stringify(body))
      .digest('hex');
    const validContext: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          body,
          rawBody: Buffer.from(JSON.stringify(body)),
          headers: {
            'x-dinedash-event-id': 'evt-1',
            'x-dinedash-signature': signature,
          },
        }),
      }),
    };
    expect(guard.canActivate(validContext)).toBe(true);
    const invalidContext: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          body,
          rawBody: Buffer.from(JSON.stringify(body)),
          headers: {
            'x-dinedash-event-id': 'evt-2',
            'x-dinedash-signature': 'bad',
          },
        }),
      }),
    };
    expect(() => guard.canActivate(invalidContext)).toThrow(
      UnauthorizedException,
    );
  });
});
