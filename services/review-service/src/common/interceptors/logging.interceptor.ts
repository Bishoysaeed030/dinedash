import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

interface RequestInfo {
  method: string;
  url: string;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor<unknown, unknown> {
  intercept(
    ctx: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    const start = Date.now();
    const req = ctx.switchToHttp().getRequest<RequestInfo>();
    return next
      .handle()
      .pipe(
        tap(() =>
          console.log(`${req.method} ${req.url} ${Date.now() - start}ms`),
        ),
      );
  }
}
