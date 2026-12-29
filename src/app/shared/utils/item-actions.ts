import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ErrorTexts } from '@core/api/error-texts';
import { ClientGate } from '@core/auth/client-gate';
import { FavoriteType } from '@core/models/engagement';
import { FavoritesService } from '@core/services/favorites.service';

/**
 * What a client does from a card or a public page: the heart, and "write to them". A page provides
 * it (`providers: [ItemActions]`), shows `error()` in one `app-form-error`, and its cards share it.
 */
@Injectable()
export class ItemActions {
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);
  private readonly texts = inject(ErrorTexts);

  readonly error = signal('');

  isFavorite(type: FavoriteType, id: string): boolean {
    return this.favorites.isFavorite(type, id);
  }

  toggleFavorite(type: FavoriteType, id: string): void {
    if (this.allowed()) this.run(this.favorites.toggle(type, id));
  }

  chat(type: 'ARTISAN' | 'GUIDE', id: string): void {
    if (this.allowed()) this.run(this.gate.chatWith(type, id));
  }

  /** A visitor goes to the sign-in; a partner or a staff member reads why not. */
  private allowed(): boolean {
    this.error.set('');
    if (this.gate.allow()) return true;
    if (this.gate.signedInOtherRole()) this.error.set('COMMON.CLIENTS_ONLY');
    return false;
  }

  private run(action: Observable<unknown>): void {
    action.subscribe({
      error: (err: unknown) => this.error.set(this.texts.of(err, { FAVORITE_LIMIT_REACHED: 'FAVOURITES.LIMIT_REACHED', NOT_FOUND: 'FAVOURITES.UNAVAILABLE' })),
    });
  }
}
