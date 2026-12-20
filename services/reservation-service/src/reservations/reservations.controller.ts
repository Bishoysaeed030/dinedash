import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { QueryReservationsDto } from './dto/query-reservations.dto';
import { UpdateReservationStatusDto } from './dto/update-status.dto';
import { ReservationsService } from './reservations.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Roles, RolesGuard } from './guards/roles.guard';
import { ParseObjectIdPipe } from './pipes/parse-object-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('reservations')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(LoggingInterceptor)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @Roles('admin', 'customer')
  create(@Body() dto: CreateReservationDto) {
    return this.reservationsService.create(dto);
  }

  @Get()
  @Roles('admin', 'customer')
  findAll(@Query() query: QueryReservationsDto) {
    return this.reservationsService.findAll(query);
  }

  @Get(':id')
  @Roles('admin', 'customer')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.reservationsService.findOne(id);
  }

  @Patch(':id/status')
  @Roles('admin', 'customer')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateReservationStatusDto,
  ) {
    return this.reservationsService.updateStatus(id, dto.status, dto.note);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.reservationsService.remove(id);
  }
}
