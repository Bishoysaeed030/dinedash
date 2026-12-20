import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface ExceptionResponse {
  message?: string | string[];
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload =
      exception instanceof HttpException
        ? exception.getResponse()
        : { message: 'Internal server error' };
    let message = 'Request failed';
    if (typeof payload === 'string') message = payload;
    else {
      const detail = (payload as ExceptionResponse).message;
      if (Array.isArray(detail)) message = detail.join(', ');
      else if (typeof detail === 'string') message = detail;
    }
    response.status(status).json({
      success: false,
      error: { statusCode: status, message },
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
