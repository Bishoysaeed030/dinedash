import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateTableDto } from './dto/create-table.dto';
import { QueryTablesDto } from './dto/query-tables.dto';
import { UpdateTableDto } from './dto/update-table.dto';
import { UpdatesQueryDto } from './dto/updates-query.dto';
import { RestaurantTable, TableDocument } from './table.schema';
import { TableEventsService } from './table-events.service';

/** Long-polling ceiling. A request is never held longer than this. */
const MAX_HOLD_SECONDS = 30;

@Injectable()
export class TablesService {
  constructor(
    @InjectModel(RestaurantTable.name)
    private readonly tableModel: Model<TableDocument>,
    private readonly events: TableEventsService,
  ) {}

  private nowVersion() {
    return Date.now();
  }

  async create(dto: CreateTableDto) {
    const duplicate = await this.tableModel.findOne({
      restaurantId: dto.restaurantId,
      tableNumber: dto.tableNumber,
    });
    if (duplicate) {
      throw new ConflictException(
        `Table ${dto.tableNumber} already exists in this restaurant`,
      );
    }

    const table = await this.tableModel.create({
      ...dto,
      status: 'free',
      version: this.nowVersion(),
    });
    this.events.publish(table.version);
    return table;
  }

  async findAll(query: QueryTablesDto) {
    const filter: Record<string, any> = {};
    if (query.restaurantId) filter.restaurantId = query.restaurantId;
    if (query.status) filter.status = query.status;
    if (query.minCapacity) filter.capacity = { $gte: query.minCapacity };

    const items = await this.tableModel
      .find(filter)
      .sort({ tableNumber: 1 })
      .limit(query.limit ?? 100)
      .lean();

    return { total: items.length, items };
  }

  async findOne(id: string) {
    const table = await this.tableModel.findById(id).lean();
    if (!table) throw new NotFoundException(`Table ${id} not found`);
    return table;
  }

  async update(id: string, dto: UpdateTableDto) {
    const updated = await this.tableModel
      .findByIdAndUpdate(
        id,
        { ...dto, version: this.nowVersion() },
        { new: true, runValidators: true },
      )
      .lean();

    if (!updated) throw new NotFoundException(`Table ${id} not found`);
    this.events.publish(updated.version);
    return updated;
  }

  async remove(id: string) {
    const table = await this.tableModel.findById(id);
    if (!table) throw new NotFoundException(`Table ${id} not found`);
    if (table.status !== 'free') {
      throw new BadRequestException(
        'This table is reserved or occupied and cannot be deleted',
      );
    }
    await table.deleteOne();
    this.events.publish(this.nowVersion());
    return { deleted: true, id };
  }

  /**
   * Marks a table reserved for a reservation.
   *
   * The status check is inside the query, so two reservations racing for the
   * same table cannot both win: only the one that finds the table still free
   * gets it back.
   */
  async hold(id: string, reservationId: string) {
    const table = await this.tableModel.findOneAndUpdate(
      { _id: id, status: 'free' },
      {
        $set: {
          status: 'reserved',
          currentReservationId: reservationId,
          version: this.nowVersion(),
        },
      },
      { new: true },
    );

    if (!table) {
      throw new ConflictException(
        'That table is no longer free. Pick another one.',
      );
    }

    this.events.publish(table.version);
    return table;
  }

  /** Frees a table when its reservation is cancelled or the guests leave. */
  async release(id: string) {
    const table = await this.tableModel.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'free',
          currentReservationId: null,
          version: this.nowVersion(),
        },
      },
      { new: true },
    );

    if (!table) throw new NotFoundException(`Table ${id} not found`);
    this.events.publish(table.version);
    return table;
  }

  /** The highest version currently stored, optionally for one restaurant. */
  async currentVersion(restaurantId?: string): Promise<number> {
    const filter: Record<string, any> = {};
    if (restaurantId) filter.restaurantId = restaurantId;

    const newest = await this.tableModel
      .findOne(filter)
      .sort({ version: -1 })
      .select('version')
      .lean();

    return newest?.version ?? 0;
  }

  private async snapshot(restaurantId: string | undefined, version: number) {
    const filter: Record<string, any> = {};
    if (restaurantId) filter.restaurantId = restaurantId;

    const tables = await this.tableModel
      .find(filter)
      .sort({ tableNumber: 1 })
      .lean();

    return { changed: true, version, count: tables.length, tables };
  }

  /**
   * The real-time feature: long polling.
   *
   * If the caller already has the newest version we hold the request open for
   * up to `timeout` seconds. The moment any table changes, every waiting
   * request is answered with the new state. If nothing happens we answer with
   * changed:false and the browser asks again immediately.
   */
  async waitForUpdates(query: UpdatesQueryDto) {
    const holdSeconds = Math.min(query.timeout ?? 25, MAX_HOLD_SECONDS);
    const since = query.since ?? 0;
    const startedAt = Date.now();

    const first = await this.currentVersion(query.restaurantId);
    if (first > since) {
      return {
        ...(await this.snapshot(query.restaurantId, first)),
        waitedMs: 0,
      };
    }

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        subscription.unsubscribe();
        resolve();
      };

      const timer = setTimeout(finish, holdSeconds * 1000);
      const subscription = this.events.changes$.subscribe(() => finish());
    });

    const after = await this.currentVersion(query.restaurantId);

    if (after <= since) {
      // Nothing changed while we waited: tell the browser to ask again.
      return {
        changed: false,
        version: after,
        count: 0,
        tables: [],
        waitedMs: Date.now() - startedAt,
      };
    }

    return {
      ...(await this.snapshot(query.restaurantId, after)),
      waitedMs: Date.now() - startedAt,
    };
  }
}
