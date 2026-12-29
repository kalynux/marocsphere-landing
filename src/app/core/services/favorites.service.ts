import { Injectable, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, of, tap } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Session } from '../auth/session';
import { Favorite, FavoriteType } from '../models/engagement';
import { enc } from './catalog.service';

const TYPES: FavoriteType[] = ['PRODUCT', 'EXPERIENCE', 'ARTISAN', 'GUIDE'];

/** The client's favorites, and which items are favorites (for the heart on every card). */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly api = inject(Api);
  private readonly session = inject(Session);

  /** `TYPE:id` of every favorite, once {@link loadIds} ran. */
  private readonly ids = signal<ReadonlySet<string>>(new Set());

  isFavorite(type: FavoriteType, id: string): boolean {
    return this.ids().has(`${type}:${id}`);
  }

  loadIds(): Observable<void> {
    if (!this.session.isClient()) {
      this.ids.set(new Set());
      return of(undefined);
    }
    return forkJoin(
      TYPES.map((t) => this.api.get<{ itemType: FavoriteType; itemIds: string[] }>('/client/favorites/ids', { itemType: t })),
    ).pipe(
      map((lists) => new Set(lists.flatMap((l) => l.itemIds.map((id) => `${l.itemType}:${id}`)))),
      tap((set) => this.ids.set(set)),
      map(() => undefined),
    );
  }

  list(query: Query = {}): Observable<Page<Favorite>> {
    return this.api.page<Favorite>('/client/favorites', query).pipe(
      tap((page) => this.ids.update((s) => new Set([...s, ...page.items.map((f) => `${f.itemType}:${f.itemId}`)]))),
    );
  }

  add(itemType: FavoriteType, itemId: string): Observable<Favorite> {
    return this.api.post<Favorite>('/client/favorites', { itemType, itemId }).pipe(
      tap(() => this.ids.update((s) => new Set(s).add(`${itemType}:${itemId}`))),
    );
  }

  remove(itemType: FavoriteType, itemId: string): Observable<null> {
    return this.api.delete<null>(`/client/favorites/${itemType}/${enc(itemId)}`).pipe(
      tap(() =>
        this.ids.update((s) => {
          const next = new Set(s);
          next.delete(`${itemType}:${itemId}`);
          return next;
        }),
      ),
    );
  }

  toggle(itemType: FavoriteType, itemId: string): Observable<boolean> {
    return this.isFavorite(itemType, itemId)
      ? this.remove(itemType, itemId).pipe(map(() => false))
      : this.add(itemType, itemId).pipe(map(() => true));
  }

  signedOut(): void {
    this.ids.set(new Set());
  }
}
