import { DestroyRef, computed, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { Page, PageMeta } from '@core/api/api';
import { ErrorTexts } from '@core/api/error-texts';

/** A list read page by page with "load more", and its states. */
export class PagedList<T> {
  readonly items = signal<T[]>([]);
  readonly meta = signal<PageMeta | null>(null);
  readonly loading = signal(false);
  /** A translation key or a finished text (`app-form-error`). */
  readonly error = signal('');
  readonly hasMore = computed(() => {
    const m = this.meta();
    return !!m && m.page < m.pages;
  });
  /** Read, and nothing in it. */
  readonly empty = computed(() => !!this.meta() && !this.loading() && this.items().length === 0);
  private request?: Subscription;
  private failedPage = 1;

  constructor(
    private readonly fetch: (page: number) => Observable<Page<T>>,
    private readonly texts: ErrorTexts,
  ) {}

  /** From the first page; an answer still on its way is dropped. `clear: false` keeps the old items meanwhile. */
  reload(clear = true): void {
    if (clear) this.forget();
    this.load(1);
  }

  more(): void {
    const m = this.meta();
    if (m && m.page < m.pages && !this.loading()) this.load(m.page + 1);
  }

  /** Asks again for the page that failed. */
  retry(): void {
    this.load(this.failedPage);
  }

  stop(): void {
    this.request?.unsubscribe();
  }

  private forget(): void {
    this.items.set([]);
    this.meta.set(null);
  }

  private load(page: number): void {
    this.stop();
    this.loading.set(true);
    this.error.set('');
    this.request = this.fetch(page).subscribe({
      next: (result) => {
        this.items.update((items) => (page === 1 ? result.items : [...items, ...result.items]));
        this.meta.set(result.meta);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.failedPage = page;
        if (page === 1) this.forget();
        this.loading.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }
}

/** In an injection context; it stops with the page. */
export function pagedList<T>(fetch: (page: number) => Observable<Page<T>>): PagedList<T> {
  const list = new PagedList(fetch, inject(ErrorTexts));
  inject(DestroyRef).onDestroy(() => list.stop());
  return list;
}
