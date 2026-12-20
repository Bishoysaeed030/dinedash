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
  originalUrl?: string;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor<unknown, unknown> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    const started = Date.now();
    const req = context.switchToHttp().getRequest<RequestInfo>();
    return next
      .handle()
      .pipe(
        tap(() =>
          console.log(
            `${req.method} ${req.originalUrl ?? req.url} ${Date.now() - started}ms`,
          ),
        ),
      );
  }
}
