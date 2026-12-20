import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';

interface SuccessEnvelope {
  success?: boolean;
}

@Injectable()
export class ResponseTransformInterceptor implements NestInterceptor<
  unknown,
  unknown
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    return next.handle().pipe(
      map((data: unknown) => {
        if (
          typeof data === 'object' &&
          data !== null &&
          'success' in data &&
          (data as SuccessEnvelope).success
        )
          return data;
        return { success: true, data, timestamp: new Date().toISOString() };
      }),
    );
  }
}
