import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { OrderGateway } from './order.gateway';
import { Order, OrderSchema } from './order.schema';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { ServiceKeyGuard } from '../common/service-key.guard';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';

@Module({
    imports: [
        HttpModule,
        JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
        MongooseModule.forFeature([
            { name: Order.name, schema: OrderSchema },
        ]),
    ],
    controllers: [OrderController],
    providers: [OrderService, OrderGateway, JwtAuthGuard, ServiceKeyGuard, ParseObjectIdPipe],
    exports: [OrderService],
})
export class OrderModule { }