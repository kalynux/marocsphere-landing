import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PublicArtisan } from '@core/models/catalog';
import { craftLabelKey } from '@shared/utils/catalog-labels';
import { avatarUrl, fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { HeartButton } from '../heart-button';
import { Rating } from '../rating';

/** An artisan in a list. The page provides `ItemActions`. */
@Component({
  selector: 'app-artisan-card',
  imports: [RouterLink, TranslatePipe, HeartButton, Rating],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block h-full' },
  template: `@let a = artisan();
  <article class="h-full bg-card border border-border rounded-3xl p-6 flex flex-col gap-4 hover:shadow-lg transition-all duration-300 relative">
    <app-heart-button type="ARTISAN" [id]="a.id" class="absolute top-4 end-4 z-10" />
    <div class="flex items-center gap-4 pe-12">
      <img [src]="avatarUrl(name())" alt="" class="w-20 h-20 shrink-0 rounded-3xl border-4 border-primary/10 shadow-md" />
      <div class="min-w-0 space-y-1">
        <h3 class="font-heading font-bold text-xl text-foreground break-words"><a [routerLink]="['/artisans', a.id]" class="hover:text-primary">{{ name() }}</a></h3>
        <p class="text-xs font-semibold text-primary">{{ craftLabelKey(a.craftCategory) | translate }}</p>
        <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          @if (a.city) { <span class="flex items-center gap-1"><iconify-icon icon="lucide:map-pin" class="text-primary"></iconify-icon> {{ a.city }}</span> }
          <app-rating [of]="a" />
        </p>
      </div>
    </div>
    <div class="flex-1 space-y-3">
      @if (a.bio) { <p class="text-sm text-muted-foreground leading-relaxed line-clamp-3">{{ a.bio }}</p> }
      <div class="flex flex-wrap gap-2 text-[11px]">
        @if (a.cooperative) { <span class="px-2 py-1 rounded-lg bg-muted text-foreground">{{ a.cooperative.name }}</span> }
        @if (a.exportEligible) { <span class="px-2 py-1 rounded-lg bg-sky-50 text-sky-700">{{ 'ARTISAN_PROFILE.SHIPS_ABROAD' | translate }}</span> }
      </div>
    </div>
    <div class="flex gap-2 pt-4 border-t border-border/40">
      <a [routerLink]="['/artisans', a.id]" class="flex-1 py-2.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold text-center shadow-sm hover:bg-primary/95 transition-all">{{ 'MARKETPLACE.VIEW_DETAILS' | translate }}</a>
      <button type="button" (click)="actions.chat('ARTISAN', a.id)" [attr.aria-label]="'ARTISAN_PROFILE.CHAT' | translate"
        class="px-4 py-2.5 rounded-xl bg-muted text-foreground text-xs font-semibold hover:bg-secondary hover:text-secondary-foreground transition-all flex items-center gap-1">
        <iconify-icon icon="lucide:message-circle"></iconify-icon> {{ 'MARKETPLACE.CHAT' | translate }}
      </button>
    </div>
  </article>`,
})
export class ArtisanCardView {
  readonly artisan = input.required<PublicArtisan>();
  protected readonly name = computed(() => fullName(this.artisan().firstName, this.artisan().lastName));
  protected readonly actions = inject(ItemActions);
  protected readonly avatarUrl = avatarUrl;
  protected readonly craftLabelKey = craftLabelKey;
}
