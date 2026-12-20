import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health() {
    return { service: 'delivery-service', status: 'ok' };
  }
}
