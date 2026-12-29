import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PublicReview } from '@core/models/catalog';
import { Session } from '@core/auth/session';
import { CatalogService } from '@core/services/catalog.service';
import { ReviewsService } from '@core/services/reviews.service';
import { DatePipe } from '@shared/pipes/date-time.pipe';

import { avatarUrl } from '@shared/utils/display.utils';
import { pagedList } from '@shared/utils/paged-list';
import { ListFoot } from './list-foot';
import { ReportButton } from './report-button';
import { StarRow } from './star-row';

const PAGE_SIZE = 10;
const SORTS = [
  { value: 'newest', key: 'REVIEW_LIST.NEWEST' },
  { value: 'rating_desc', key: 'REVIEW_LIST.RATING_DESC' },
  { value: 'rating_asc', key: 'REVIEW_LIST.RATING_ASC' },
];

/** The visible reviews of an artisan or a guide. */
@Component({
  selector: 'app-review-list',
  imports: [TranslatePipe, DatePipe, ListFoot, ReportButton, StarRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-heading font-bold text-xl text-foreground">{{ 'REVIEW_LIST.TITLE' | translate }}</h2>
      @if ((list.meta()?.total ?? 0) > 1) {
      <label class="flex items-center gap-2 text-xs text-muted-foreground">{{ 'REVIEW_LIST.SORT' | translate }}
        <select (change)="setSort($any($event.target).value)" class="px-3 py-2 rounded-xl bg-card border border-border text-sm text-foreground">
          @for (s of sorts; track s.value) { <option [value]="s.value" [selected]="s.value === sort()">{{ s.key | translate }}</option> }
        </select>
      </label>
      }
    </div>
    @if (list.empty()) { <p class="text-sm text-muted-foreground">{{ 'REVIEW_LIST.EMPTY' | translate }}</p> }
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      @for (r of list.items(); track r.id) {
      <article class="bg-card border border-border rounded-2xl p-5 space-y-3">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <img [src]="avatarUrl(r.authorName)" alt="" class="w-10 h-10 shrink-0 rounded-full" />
            <div class="min-w-0">
              <p class="text-sm font-bold text-foreground truncate">{{ r.authorName || ('REVIEW_LIST.FORMER_CLIENT' | translate) }}</p>
              <span class="text-[11px] text-muted-foreground">{{ r.createdAt | msDate }}</span>
            </div>
          </div>
          <app-star-row [rating]="r.rating" class="shrink-0" />
        </div>
        @if (r.comment) { <p class="text-sm text-muted-foreground leading-relaxed break-words">“{{ r.comment }}”</p> }
        @if (r.id === mine()) { <p class="text-xs text-muted-foreground">{{ 'REVIEW_LIST.YOURS' | translate }}</p> }
        @else { <app-report-button itemType="REVIEW" [itemId]="r.id" /> }
      </article>
      }
    </div>
    <app-list-foot [list]="list" />
  </div>`,
})
export class ReviewList {
  readonly of = input.required<'ARTISAN' | 'GUIDE'>();
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  protected readonly sorts = SORTS;
  protected readonly sort = signal('newest');
  protected readonly list = pagedList<PublicReview>((page) => {
    const query = { page, limit: PAGE_SIZE, sort: this.sort() };
    return this.of() === 'ARTISAN' ? this.catalog.artisanReviews(this.id(), query) : this.catalog.guideReviews(this.id(), query);
  });
  protected readonly avatarUrl = avatarUrl;
  /** The id of the client's own review, which they cannot report. */
  protected readonly mine = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.id();
      untracked(() => {
        this.sort.set('newest');
        this.list.reload();
      });
    });
    const session = inject(Session);
    const reviews = inject(ReviewsService);
    effect((onCleanup) => {
      this.mine.set(null);
      if (!session.isClient()) return;
      const asked = reviews.mineOf({ type: this.of(), id: this.id() }).subscribe({ next: (r) => this.mine.set(r?.id ?? null), error: () => undefined });
      onCleanup(() => asked.unsubscribe());
    });
  }

  protected setSort(sort: string): void {
    this.sort.set(sort);
    this.list.reload(false);
  }
}
