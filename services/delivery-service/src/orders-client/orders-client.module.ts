import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OrdersClientService } from './orders-client.service';

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseURL: config.get<string>('ORDER_SERVICE_URL') ?? 'http://localhost:3003',
        timeout: 5000,
        headers: { 'x-service-key': config.get<string>('SERVICE_API_KEY') ?? '' },
      }),
    }),
  ],
  providers: [OrdersClientService],
  exports: [OrdersClientService],
})
export class OrdersClientModule {}
