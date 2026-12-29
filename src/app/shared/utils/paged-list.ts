import { DestroyRef, computed, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { Page, PageMeta } from '@core/api/api';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';

/** A list read page by page with "load more", and its states. */
export class PagedList<T> {
  readonly items = signal<T[]>([]);
  readonly meta = signal<PageMeta | null>(null);
  readonly loading = signal(false);
  /** A translation key or a finished text (`app-form-error`). */
  readonly error = signal('');
  /** The API's code of that error. */
  readonly code = signal('');
  readonly hasMore = computed(() => {
    const m = this.meta();
    return !!m && m.page < m.pages;
  });
  /** Read, and nothing in it. */
  readonly empty = computed(() => !!this.meta() && !this.loading() && this.items().length === 0 && !this.hasMore());
  private request?: Subscription;
  private failed = { page: 1, fresh: true };
  private dropped = 0;

  /** `idOf`: for a list that grows at its start while it is read, so that no item shows twice. */
  constructor(
    private readonly fetch: (page: number) => Observable<Page<T>>,
    private readonly texts: ErrorTexts,
    private readonly idOf?: (item: T) => string,
  ) {}

  /** From the first page; an answer still on its way is dropped. `clear: false` keeps the old items meanwhile. */
  reload(clear = true): void {
    if (clear) this.forget();
    this.load(1, true);
  }

  more(): void {
    const m = this.meta();
    if (!m || m.page >= m.pages || this.loading()) return;
    // What was dropped pulled the rest forward: the next items start on a page already read.
    const page = m.page + 1 - (this.idOf ? Math.ceil(this.dropped / m.limit) : 0);
    this.load(Math.max(1, page), false);
  }

  /** Asks again for the page that failed. */
  retry(): void {
    this.load(this.failed.page, this.failed.fresh);
  }

  /** Items that no longer exist. */
  drop(gone: (item: T) => boolean): void {
    const left = this.items().filter((item) => !gone(item));
    this.dropped += this.items().length - left.length;
    this.items.set(left);
  }

  stop(): void {
    this.request?.unsubscribe();
  }

  private forget(): void {
    this.items.set([]);
    this.meta.set(null);
  }

  private load(page: number, fresh: boolean): void {
    this.stop();
    this.loading.set(true);
    this.error.set('');
    this.code.set('');
    this.request = this.fetch(page).subscribe({
      next: (result) => {
        this.items.update((items) => (fresh ? result.items : [...items, ...this.unseen(items, result.items)]));
        this.dropped = 0;
        this.meta.set(result.meta);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.failed = { page, fresh };
        if (fresh) this.forget();
        this.loading.set(false);
        this.code.set(ApiError.from(err).code);
        this.error.set(this.texts.of(err));
      },
    });
  }

  private unseen(shown: T[], more: T[]): T[] {
    if (!this.idOf) return more;
    const ids = new Set(shown.map(this.idOf));
    return more.filter((item) => !ids.has(this.idOf!(item)));
  }
}

/** In an injection context; it stops with the page. */
export function pagedList<T>(fetch: (page: number) => Observable<Page<T>>, idOf?: (item: T) => string): PagedList<T> {
  const list = new PagedList(fetch, inject(ErrorTexts), idOf);
  inject(DestroyRef).onDestroy(() => list.stop());
  return list;
}
