import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { AppNotification } from '../models/engagement';
import { enc } from './catalog.service';

/** My notifications (`/api/account/notifications`) and the bell's unread count. */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly api = inject(Api);

  readonly unread = signal(0);

  refreshUnread(): Observable<{ count: number }> {
    return this.api
      .get<{ count: number }>('/account/notifications/unread-count')
      .pipe(tap((c) => this.unread.set(c.count)));
  }

  list(query: Query = {}): Observable<Page<AppNotification>> {
    return this.api.page('/account/notifications', query);
  }

  markRead(id: string): Observable<AppNotification> {
    return this.api
      .patch<AppNotification>(`/account/notifications/${enc(id)}/read`)
      .pipe(tap(() => this.unread.update((n) => Math.max(0, n - 1))));
  }

  markAllRead(): Observable<{ updated: number }> {
    return this.api.patch<{ updated: number }>('/account/notifications/read-all').pipe(tap(() => this.unread.set(0)));
  }

  remove(id: string): Observable<null> {
    return this.api.delete(`/account/notifications/${enc(id)}`);
  }
}
