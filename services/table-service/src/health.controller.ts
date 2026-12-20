import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      service: 'table-service',
      status: 'ok',
      realtime: 'long polling on /tables/updates',
      time: new Date().toISOString(),
    };
  }
}
