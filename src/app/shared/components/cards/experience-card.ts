import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, booleanAttribute, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ExperienceCard } from '@core/models/catalog';
import { DurationPipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { HeartButton } from '../heart-button';
import { Photo } from '../photo';
import { Rating } from '../rating';
import { Approx } from '@shared/components/approx';

/** An experience in a list. The page provides `ItemActions`. */
@Component({
  selector: 'app-experience-card',
  imports: [RouterLink, TranslatePipe, MadPipe, DurationPipe, HeartButton, Photo, Rating, Approx],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block h-full' },
  template: `@let e = experience();
  <article class="h-full bg-card rounded-3xl overflow-hidden border border-border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group relative">
    <app-heart-button type="EXPERIENCE" [id]="e.id" class="absolute top-4 end-4 z-10" />
    <a [routerLink]="['/experiences', e.id]" class="relative aspect-[4/3] overflow-hidden bg-muted block" tabindex="-1" aria-hidden="true">
      <app-photo [sizes]="e.coverSizes" [url]="e.coverUrl" [first]="first()" class="w-full h-full group-hover:scale-105 transition-transform duration-500" />
      <span class="absolute bottom-4 start-4 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-lg">{{ 'CATEGORY.' + e.category | translate }}</span>
    </a>
    <div class="p-6 flex-1 flex flex-col gap-4">
      <div class="flex-1">
        @if (e.city) {
        <p class="flex items-center gap-1 text-xs text-muted-foreground mb-2"><iconify-icon icon="lucide:map-pin" class="text-primary"></iconify-icon> {{ e.city }}</p>
        }
        <h3 class="font-heading font-bold text-lg text-foreground group-hover:text-primary transition-colors leading-snug break-words">
          <a [routerLink]="['/experiences', e.id]">{{ e.title }}</a>
        </h3>
      </div>
      <div class="flex items-center justify-between gap-2 border-t border-border/60 pt-4 text-xs">
        <span class="font-bold text-foreground text-sm">{{ e.pricePerPerson | mad }}
          <span class="text-xs font-normal text-muted-foreground">{{ 'MARKETPLACE.PER_PERSON' | translate }}</span> <app-approx [of]="e.pricePerPerson" /></span>
        <span class="flex items-center gap-1 text-muted-foreground whitespace-nowrap"><iconify-icon icon="lucide:clock"></iconify-icon> {{ e.durationMinutes | msDuration }}</span>
      </div>
      @if (!ownPage()) {
      <div class="flex items-center justify-between gap-3 border-t border-border/60 pt-4 text-xs">
        <div class="min-w-0">
          <a [routerLink]="['/guides', e.guide.id]" class="font-bold text-foreground hover:text-primary block truncate">{{ fullName(e.guide.firstName, e.guide.lastName) }}</a>
          <span class="flex items-center gap-2 text-[11px] text-muted-foreground">{{ 'MARKETPLACE.VERIFIED_GUIDE' | translate }} <app-rating [of]="e.guide" quiet /></span>
        </div>
        <button type="button" (click)="actions.chat('GUIDE', e.guide.id)"
          class="shrink-0 p-2.5 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/95 transition-all inline-flex items-center justify-center"
          [attr.aria-label]="'MARKETPLACE.CHAT_WITH_GUIDE' | translate" [title]="'MARKETPLACE.CHAT_WITH_GUIDE' | translate">
          <iconify-icon icon="lucide:message-circle" class="text-sm"></iconify-icon>
        </button>
      </div>
      }
    </div>
  </article>`,
})
export class ExperienceCardView {
  readonly experience = input.required<ExperienceCard>();
  /** On the guide's own page: who gives it is already said. */
  readonly ownPage = input(false, { transform: booleanAttribute });
  readonly first = input(false);
  protected readonly actions = inject(ItemActions);
  protected readonly fullName = fullName;
}
