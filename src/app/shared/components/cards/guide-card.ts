import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PublicGuide } from '@core/models/catalog';
import { LanguagesPipe } from '@shared/pipes/language.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { HeartButton } from '../heart-button';
import { Rating } from '../rating';
import { Approx } from '@shared/components/approx';

/** A guide in a list. The page provides `ItemActions`. */
@Component({
  selector: 'app-guide-card',
  imports: [RouterLink, TranslatePipe, MadPipe, LanguagesPipe, HeartButton, Rating, Approx],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block h-full' },
  template: `@let g = guide();
  <article class="h-full bg-card border border-border rounded-3xl p-6 flex flex-col gap-4 hover:shadow-lg transition-all duration-300 relative">
    <app-heart-button type="GUIDE" [id]="g.id" class="absolute top-4 end-4 z-10" />
    <div class="flex items-center gap-4 pe-12">
      <img [src]="avatarUrl(name())" alt="" class="w-20 h-20 shrink-0 rounded-full border-4 border-secondary/20 shadow-md" />
      <div class="min-w-0 space-y-1">
        <h3 class="font-heading font-bold text-xl text-foreground break-words"><a [routerLink]="['/guides', g.id]" class="hover:text-primary">{{ name() }}</a></h3>
        <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          @if (g.city) { <span class="flex items-center gap-1"><iconify-icon icon="lucide:map-pin" class="text-primary"></iconify-icon> {{ g.city }}</span> }
          <app-rating [of]="g" />
          @if (g.yearsOfExperience) { <span>{{ 'MARKETPLACE.YEARS_EXP' | translate: { years: g.yearsOfExperience } }}</span> }
        </p>
      </div>
    </div>
    <div class="flex-1 space-y-3">
      @if (g.bio) { <p class="text-sm text-muted-foreground leading-relaxed line-clamp-3">{{ g.bio }}</p> }
      @if (g.languages.length) {
      <p class="text-xs text-muted-foreground"><span class="font-semibold text-foreground">{{ 'MARKETPLACE.LANGUAGES' | translate }}:</span> {{ g.languages | msLanguages }}</p>
      }
      @if (g.specialties.length) {
      <div class="flex flex-wrap gap-2 text-[11px]">
        @for (s of g.specialties; track s) { <span class="px-2 py-1 rounded-lg bg-primary/10 text-primary">{{ s }}</span> }
      </div>
      }
    </div>
    <div class="flex gap-2 pt-4 border-t border-border/40">
      @if (g.privateTour; as tour) {
      <a [routerLink]="['/book/guide', g.id]" class="flex-1 py-2.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold text-center shadow-sm hover:bg-primary/95 transition-all">
        {{ 'MARKETPLACE.BOOK_GUIDE' | translate }} · {{ tour.pricePerHour | mad }} {{ 'MARKETPLACE.PER_HOUR' | translate }} <app-approx [of]="tour.pricePerHour" style="color: inherit" />
      </a>
      } @else {
      <a [routerLink]="['/guides', g.id]" class="flex-1 py-2.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold text-center shadow-sm hover:bg-primary/95 transition-all">{{ 'MARKETPLACE.VIEW_DETAILS' | translate }}</a>
      }
      <button type="button" (click)="actions.chat('GUIDE', g.id)" [attr.aria-label]="'MARKETPLACE.CHAT_WITH_GUIDE' | translate"
        class="px-4 py-2.5 rounded-xl bg-muted text-foreground text-xs font-semibold hover:bg-secondary hover:text-secondary-foreground transition-all flex items-center gap-1">
        <iconify-icon icon="lucide:message-circle"></iconify-icon> {{ 'MARKETPLACE.CHAT' | translate }}
      </button>
    </div>
  </article>`,
})
export class GuideCardView {
  readonly guide = input.required<PublicGuide>();
  protected readonly name = computed(() => fullName(this.guide().firstName, this.guide().lastName));
  protected readonly actions = inject(ItemActions);
  protected readonly avatarUrl = avatarUrl;
}
