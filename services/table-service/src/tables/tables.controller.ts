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
import { CreateTableDto } from './dto/create-table.dto';
import { HoldTableDto } from './dto/hold-table.dto';
import { QueryTablesDto } from './dto/query-tables.dto';
import { UpdateTableDto } from './dto/update-table.dto';
import { UpdatesQueryDto } from './dto/updates-query.dto';
import { TablesService } from './tables.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Roles, RolesGuard } from './guards/roles.guard';
import { ParseObjectIdPipe } from './pipes/parse-object-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('tables')
@UseInterceptors(LoggingInterceptor)
export class TablesController {
  constructor(private readonly tablesService: TablesService) {}

  // Public: the availability page is readable before signing in.
  @Get()
  findAll(@Query() query: QueryTablesDto) {
    return this.tablesService.findAll(query);
  }

  /**
   * The long-polling endpoint. Held open until a table changes.
   * Declared before ':id' so "updates" is not read as an id.
   */
  @Get('updates')
  updates(@Query() query: UpdatesQueryDto) {
    return this.tablesService.waitForUpdates(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.tablesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  create(@Body() dto: CreateTableDto) {
    return this.tablesService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateTableDto,
  ) {
    return this.tablesService.update(id, dto);
  }

  /** Called by the Reservation Service when it books this table. */
  @Post(':id/hold')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'customer', 'service')
  hold(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: HoldTableDto,
  ) {
    return this.tablesService.hold(id, dto.reservationId);
  }

  @Post(':id/release')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'customer', 'service')
  release(@Param('id', ParseObjectIdPipe) id: string) {
    return this.tablesService.release(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.tablesService.remove(id);
  }
}
