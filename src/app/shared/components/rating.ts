import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, booleanAttribute, computed, inject, input } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { localeOf } from '@core/i18n/locale';

/** The rating of an artisan or a guide. Never of a product or an experience: only people are reviewed. */
@Component({
  selector: 'app-rating',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `@if (of().ratingCount > 0) {
    <span class="inline-flex items-center gap-1 whitespace-nowrap" role="img"
      [attr.aria-label]="'RATING.ARIA' | translate: { rating: average(), count: of().ratingCount }">
      <iconify-icon icon="lucide:star" class="text-amber-500"></iconify-icon>
      <strong class="text-foreground">{{ average() }}</strong>
      <span class="text-muted-foreground font-normal">({{ of().ratingCount }})</span>
    </span>
  } @else if (!quiet()) {
    <span class="inline-flex items-center px-2 py-0.5 rounded-lg bg-muted text-foreground text-[11px] font-semibold whitespace-nowrap">{{ 'RATING.NEW' | translate }}</span>
  }`,
})
export class Rating {
  readonly of = input.required<{ ratingAverage: number; ratingCount: number }>();
  /** Shows nothing instead of "New" when there is no review yet. */
  readonly quiet = input(false, { transform: booleanAttribute });

  private readonly translate = inject(TranslateService);
  protected readonly average = computed(() =>
    new Intl.NumberFormat(localeOf(this.translate.currentLang()), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(this.of().ratingAverage),
  );
}
