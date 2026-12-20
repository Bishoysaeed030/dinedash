import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { Request } from 'express';

type RawBodyRequest = Request & { rawBody?: Buffer };

@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  constructor(private config: ConfigService) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<RawBodyRequest>();
    const signature = String(req.headers['x-dinedash-signature'] ?? '').replace(
      /^sha256=/,
      '',
    );
    const eventId = String(req.headers['x-dinedash-event-id'] ?? '');
    if (!eventId)
      throw new UnauthorizedException('Missing X-DineDash-Event-Id header');
    if (!req.rawBody)
      throw new UnauthorizedException('Raw webhook body is unavailable');
    const expected = createHmac(
      'sha256',
      this.config.getOrThrow('WEBHOOK_SECRET'),
    )
      .update(req.rawBody)
      .digest('hex');
    if (
      signature.length !== expected.length ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    )
      throw new UnauthorizedException('Invalid webhook signature');
    return true;
  }
}
