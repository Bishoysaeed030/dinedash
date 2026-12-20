import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class ServiceKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.SERVICE_API_KEY;
    const supplied = context.switchToHttp().getRequest().headers['x-service-key'];
    if (!expected || supplied !== expected) throw new UnauthorizedException('Invalid service key');
    return true;
  }
}
