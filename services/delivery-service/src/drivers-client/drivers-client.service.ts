import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom, throwError } from 'rxjs';

@Injectable()
export class DriversClientService {
  constructor(
    private readonly httpService: HttpService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // Service-to-service call: sign a short-lived JWT with role "service"
  // so the Driver Service guard accepts it.
  private authHeaders(): Record<string, string> {
    const secret = this.config.get<string>('JWT_SECRET');
    if (!secret) return {};
    const token = this.jwt.sign(
      { sub: 'delivery-service', role: 'service' },
      { secret, expiresIn: '1m' },
    );
    return { Authorization: `Bearer ${token}` };
  }

  async assignDriver(driverId: string, deliveryId: string): Promise<void> {
    await firstValueFrom(
      this.httpService
        .patch(`/drivers/${encodeURIComponent(driverId)}/assign`, {
          deliveryId,
        }, { headers: this.authHeaders() })
        .pipe(catchError((error: AxiosError) => this.handleError(error))),
    );
  }

  async releaseDriver(driverId: string, deliveryId: string): Promise<void> {
    await firstValueFrom(
      this.httpService
        .patch(`/drivers/${encodeURIComponent(driverId)}/release`, {
          deliveryId,
        }, { headers: this.authHeaders() })
        .pipe(catchError((error: AxiosError) => this.handleError(error))),
    );
  }

  private handleError(error: AxiosError) {
    const status = error.response?.status;

    if (status === 404) {
      return throwError(() => new NotFoundException(
        'Driver was not found in Driver Service',
      ));
    }

    if (status === 409) {
      return throwError(() => new ConflictException(
        'Driver is unavailable or assigned to another delivery',
      ));
    }

    return throwError(() => new ServiceUnavailableException(
      'Could not communicate with Driver Service',
    ));
  }
}
