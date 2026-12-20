import { Injectable, Logger } from '@nestjs/common';

/** Holds and releases tables on the Table Service. */
@Injectable()
export class TableServiceClient {
  private readonly logger = new Logger(TableServiceClient.name);
  private readonly baseUrl =
    process.env.TABLE_SERVICE_URL || 'http://127.0.0.1:3007';

  private get authHeader() {
    return { authorization: `Bearer ${process.env.SERVICE_TOKEN || ''}` };
  }

  /**
   * Returns { ok, status } rather than a bare boolean, so the caller can tell
   * "the table is gone" (409) from "we are not allowed to ask" (401/403) and
   * report the right thing to the person using the site.
   */
  async hold(
    tableId: string,
    reservationId: string,
  ): Promise<{ ok: boolean; status: number }> {
    try {
      const res = await fetch(`${this.baseUrl}/tables/${tableId}/hold`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...this.authHeader,
        },
        body: JSON.stringify({ reservationId }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) {
        this.logger.warn(
          `Table Service refused hold on ${tableId}: HTTP ${res.status}`,
        );
      }
      return { ok: res.ok, status: res.status };
    } catch (error) {
      this.logger.warn(`Could not reach Table Service for ${tableId}: ${error}`);
      return { ok: false, status: 0 };
    }
  }

  async release(tableId: string): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/tables/${tableId}/release`, {
        method: 'POST',
        headers: { ...this.authHeader },
        signal: AbortSignal.timeout(3000),
      });
    } catch (error) {
      this.logger.warn(`Could not release table ${tableId}: ${error}`);
    }
  }
}
