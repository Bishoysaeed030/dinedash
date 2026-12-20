import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwt: JwtService) { }

    canActivate(ctx: ExecutionContext): boolean {
        const req = ctx.switchToHttp().getRequest();

        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            throw new UnauthorizedException('Missing token');
        }

        try {
            req.user = this.jwt.verify(token);
            return true;
        } catch {
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
}