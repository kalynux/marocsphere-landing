import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { NotificationsService } from '@core/services/notifications.service';
import { AppNotification } from '@core/models/engagement';
import { PageMeta } from '@core/api/api';
import { timeAgo } from '@shared/utils/display.utils';
import { notificationLink, notificationText } from '@shared/utils/notification-text';

export type NotifFilter = 'all' | 'unread';
const PAGE_SIZE = 15;
const POLL_MS = 60_000;

/** The client's notifications, newest first, paged by the API. */
@Component({
  selector: 'app-notifications',
  imports: [TranslatePipe],
  templateUrl: './notifications.html',
  styleUrls: ['./notifications.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Notifications implements OnInit {
  private readonly service = inject(NotificationsService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);

  readonly filter = signal<NotifFilter>('all');
  readonly page = signal(1);
  readonly notifications = signal<AppNotification[]>([]);
  readonly meta = signal<PageMeta | null>(null);
  readonly isLoading = signal(false);
  readonly error = signal('');
  readonly unreadCount = this.service.unread;

  constructor() {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && this.page() === 1) this.load(false);
    }, POLL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    this.load();
  }

  text(n: AppNotification): { title: string; message: string } {
    return notificationText(n, this.translate);
  }

  timeAgo(date: string): string {
    return timeAgo(date);
  }

  setFilter(filter: NotifFilter): void {
    this.filter.set(filter);
    this.page.set(1);
    this.load();
  }

  goToPage(target: number): void {
    const pages = this.meta()?.pages ?? 1;
    this.page.set(Math.min(Math.max(target, 1), pages));
    this.load();
  }

  markAllRead(): void {
    this.service.markAllRead().subscribe({
      next: () => this.notifications.update((list) => list.map((n) => ({ ...n, read: true }))),
      error: () => this.error.set('COMMON.ERROR_GENERIC'),
    });
  }

  openNotification(n: AppNotification): void {
    if (!n.read) {
      this.service.markRead(n.id).subscribe({
        next: (updated) => this.notifications.update((list) => list.map((x) => (x.id === n.id ? updated : x))),
      });
    }
    const link = notificationLink(n);
    if (link) void this.router.navigate(link.path, { queryParams: link.query });
  }

  removeNotification(event: MouseEvent, n: AppNotification): void {
    event.stopPropagation();
    this.service.remove(n.id).subscribe({
      next: () => {
        this.notifications.update((list) => list.filter((x) => x.id !== n.id));
        if (!n.read) this.service.refreshUnread().subscribe();
      },
      error: () => this.error.set('COMMON.ERROR_GENERIC'),
    });
  }

  private load(showSpinner = true): void {
    if (showSpinner) this.isLoading.set(true);
    this.error.set('');
    this.service.list({ page: this.page(), limit: PAGE_SIZE, unread: this.filter() === 'unread' ? true : null }).subscribe({
      next: (r) => {
        this.notifications.set(r.items);
        this.meta.set(r.meta);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.error.set('COMMON.ERROR_GENERIC');
      },
    });
    this.service.refreshUnread().subscribe({ error: () => undefined });
  }
}
