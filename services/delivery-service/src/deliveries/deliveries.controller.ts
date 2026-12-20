import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Sse,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { DeliveriesService } from './deliveries.service';
import { CreateDeliveryDto } from './dto/create-delivery.dto';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';
import { AssignDriverDto } from './dto/assign-driver.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { LoggingInterceptor } from '../common/interceptors/logging.interceptor';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/guards/roles.decorator';

@Controller('deliveries')
@UseInterceptors(LoggingInterceptor)
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  // Create a new delivery (called by the Order Service of Member 3)
  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'service')
  create(@Body() dto: CreateDeliveryDto) {
    return this.deliveriesService.create(dto);
  }

  // Get all deliveries (admin dashboard)
  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin')
  findAll() {
    return this.deliveriesService.findAll();
  }

  // Get delivery by order ID
  @Get('order/:orderId')
  findByOrderId(@Param('orderId') orderId: string) {
    return this.deliveriesService.findByOrderId(orderId);
  }

  // Assign a driver to a delivery
  @Patch(':id/assign-driver')
  @UseGuards(RolesGuard)
  @Roles('admin')
  assignDriver(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: AssignDriverDto,
  ) {
    return this.deliveriesService.assignDriver(id, dto.driverId);
  }

  // Update delivery status
  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('admin', 'driver')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateDeliveryStatusDto,
  ) {
    return this.deliveriesService.updateStatus(id, dto);
  }

  // Cancel delivery
  @Patch(':id/cancel')
  @UseGuards(RolesGuard)
  @Roles('admin', 'service', 'customer')
  cancel(@Param('id', ParseObjectIdPipe) id: string) {
    return this.deliveriesService.cancel(id);
  }

  // SSE: live updates for one delivery.
  // Left without a guard because the browser EventSource cannot send an
  // Authorization header.
  @Sse(':id/events')
  streamDelivery(@Param('id', ParseObjectIdPipe) id: string) {
    return this.deliveriesService.watch(id);
  }

  // Get delivery by ID
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.deliveriesService.findOne(id);
  }
}
