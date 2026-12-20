import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

export type AuthUser = {
  sub: string;
  email?: string;
  role: 'admin' | 'customer' | 'driver';
};

/**
 * Checks the Bearer token issued by the team's Authentication Service.
 *
 * The token is verified with the shared JWT secret, so this service does not
 * need to call the Auth Service on every request. The decoded user is attached
 * to request.user for the controllers and RolesGuard.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header: string = request.headers['authorization'] || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing Bearer token');
    }

    try {
      const payload = jwt.verify(
        token,
        process.env.JWT_SECRET || 'change-me-shared-jwt-secret',
      ) as any;
      request.user = {
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
      } as AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
