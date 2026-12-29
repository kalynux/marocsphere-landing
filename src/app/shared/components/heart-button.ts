import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { FavoriteType } from '@core/models/engagement';
import { ItemActions } from '@shared/utils/item-actions';

/** The heart of a card or a page: add to the favourites, or take out. The page provides `ItemActions`. */
@Component({
  selector: 'app-heart-button',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `@let on = actions.isFavorite(type(), id());
    <button type="button" (click)="actions.toggleFavorite(type(), id())"
      class="w-10 h-10 rounded-full border border-border/60 flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-all"
      [class.bg-red-500]="on" [class.text-white]="on" [class.bg-card]="!on" [class.text-primary]="!on" [attr.aria-pressed]="on"
      [attr.aria-label]="'MARKETPLACE.ADD_TO_FAVOURITES' | translate" [title]="'MARKETPLACE.ADD_TO_FAVOURITES' | translate">
      <iconify-icon icon="lucide:heart" class="text-lg"></iconify-icon>
    </button>`,
})
export class HeartButton {
  readonly type = input.required<FavoriteType>();
  readonly id = input.required<string>();
  protected readonly actions = inject(ItemActions);
}
