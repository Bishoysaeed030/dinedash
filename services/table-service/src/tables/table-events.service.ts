import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

/**
 * In-memory notifier used by long polling.
 *
 * Every write to a table emits here. A waiting request wakes up, reads the new
 * state and answers. Requests that wake up find nothing to do are simply
 * re-issued by the browser, which is what makes this long polling rather than
 * plain polling: the server holds the request until something actually changes.
 */
@Injectable()
export class TableEventsService {
  private readonly changes = new Subject<{ version: number }>();

  get changes$(): Observable<{ version: number }> {
    return this.changes.asObservable();
  }

  publish(version: number) {
    this.changes.next({ version });
  }
}
