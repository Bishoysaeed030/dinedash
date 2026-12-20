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
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<RawBodyRequest>();
    const signature = String(req.headers['x-dinedash-signature'] ?? '');
    const eventId = String(req.headers['x-dinedash-event-id'] ?? '');
    if (!eventId)
      throw new UnauthorizedException('Missing X-DineDash-Event-Id header');
    const secret = this.config.getOrThrow<string>('WEBHOOK_SECRET');
    if (!req.rawBody)
      throw new UnauthorizedException('Raw webhook body is unavailable');
    const expected = createHmac('sha256', secret)
      .update(req.rawBody)
      .digest('hex');
    const supplied = signature.replace(/^sha256=/, '').trim();
    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
    ) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return true;
  }
}
