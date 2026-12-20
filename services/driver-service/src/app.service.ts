import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health() {
    return { service: 'driver-service', status: 'ok' };
  }
}
