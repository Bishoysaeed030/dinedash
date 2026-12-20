import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RestaurantTable, RestaurantTableSchema } from './table.schema';
import { TableEventsService } from './table-events.service';
import { TablesController } from './tables.controller';
import { TablesService } from './tables.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RestaurantTable.name, schema: RestaurantTableSchema },
    ]),
  ],
  controllers: [TablesController],
  providers: [TablesService, TableEventsService],
  exports: [TablesService],
})
export class TablesModule {}
