import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * Logs every request with its method, path, status and duration, and adds an
 * X-Response-Time header so the browser can show how slow a call was.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const startedAt = Date.now();
    const label = `${request.method} ${request.url}`;

    return next.handle().pipe(
      tap(() => {
        const ms = Date.now() - startedAt;
        const status = response.statusCode;
        response.setHeader('X-Response-Time', `${ms}ms`);
        this.logger.log(`${label} -> ${status} (${ms}ms)`);
      }),
    );
  }
}
