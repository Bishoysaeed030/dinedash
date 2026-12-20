import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { DriverDeliveryDto } from './dto/driver-delivery.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { LoggingInterceptor } from '../common/interceptors/logging.interceptor';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/guards/roles.decorator';

@Controller('drivers')
@UseInterceptors(LoggingInterceptor)
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  // Create a new driver
  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin')
  create(@Body() createDriverDto: CreateDriverDto) {
    return this.driversService.create(createDriverDto);
  }

  // Get all drivers
  @Get()
  findAll() {
    return this.driversService.findAll();
  }

  // Get available drivers
  @Get('available')
  findAvailable() {
    return this.driversService.findAvailable();
  }

  // Assign a delivery to a driver (called by the Delivery Service)
  @Patch(':id/assign')
  @UseGuards(RolesGuard)
  @Roles('admin', 'service')
  assignDelivery(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: DriverDeliveryDto,
  ) {
    return this.driversService.assignDelivery(id, dto.deliveryId);
  }

  // Release a driver from a delivery (called by the Delivery Service)
  @Patch(':id/release')
  @UseGuards(RolesGuard)
  @Roles('admin', 'service')
  releaseDelivery(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: DriverDeliveryDto,
  ) {
    return this.driversService.releaseDelivery(id, dto.deliveryId);
  }

  // Update driver availability
  @Patch(':id/availability')
  @UseGuards(RolesGuard)
  @Roles('admin', 'driver')
  updateAvailability(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.driversService.updateAvailability(id, dto.isAvailable);
  }

  // Get driver by ID
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.driversService.findOne(id);
  }

  // Update driver information
  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateDriverDto: UpdateDriverDto,
  ) {
    return this.driversService.update(id, updateDriverDto);
  }
}
