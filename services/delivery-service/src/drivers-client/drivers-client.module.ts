import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { DriversClientService } from './drivers-client.service';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    CommonModule,
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        baseURL:
          configService.get<string>('DRIVER_SERVICE_URL') ??
          'http://localhost:3002',
        timeout: 5000,
      }),
    }),
  ],
  providers: [DriversClientService],
  exports: [DriversClientService],
})
export class DriversClientModule {}
