import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(getConnectionToken()) private readonly connection: Connection,
  ) {}

  @Get()
  status() {
    return {
      status: 'ok',
      service: 'promotion-service',
      database: this.databaseStatus(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  ready() {
    if (this.connection.readyState !== 1) {
      throw new ServiceUnavailableException({
        status: 'not_ready',
        service: 'promotion-service',
        database: this.databaseStatus(),
      });
    }
    return {
      status: 'ready',
      service: 'promotion-service',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }

  private databaseStatus():
    'connected' | 'disconnected' | 'connecting' | 'disconnecting' {
    switch (this.connection.readyState) {
      case 0:
        return 'disconnected';
      case 1:
        return 'connected';
      case 2:
        return 'connecting';
      case 3:
        return 'disconnecting';
      default:
        return 'disconnected';
    }
  }
}
