import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable, tap } from 'rxjs';

/** Interceptor: logs method, URL and duration of every handled request. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () =>
          this.logger.log(`${req.method} ${req.url} - ${Date.now() - start}ms`),
        error: (err: { status?: number }) =>
          this.logger.warn(
            `${req.method} ${req.url} - ${err?.status ?? 500} - ${Date.now() - start}ms`,
          ),
      }),
    );
  }
}
