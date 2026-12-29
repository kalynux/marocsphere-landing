import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { ErrorTexts } from '@core/api/error-texts';
import { OwnReview, ReviewTarget } from '@core/models/engagement';
import { ReviewsService } from '@core/services/reviews.service';
import { FormError } from './form-error/form-error';
import { StarPicker } from './star-picker';

/** My review of an artisan or a guide: already filled in when I wrote one (a person has one review per artisan or guide). */
@Component({
  selector: 'app-review-form',
  host: { class: 'block' },
  imports: [TranslatePipe, FormError, StarPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <h2 class="font-heading font-bold text-lg">{{ (mine() ? 'REVIEW_FORM.YOURS' : 'REVIEW_FORM.TITLE') | translate: { name: target().name } }}</h2>
  @if (loading()) {
  <p class="text-sm text-muted-foreground mt-3" role="status">{{ 'COMMON.LOADING' | translate }}</p>
  } @else if (loadError()) {
  <div class="mt-3 space-y-2">
    <app-form-error [text]="loadError()" />
    <button type="button" (click)="load()" class="underline text-sm font-semibold">{{ 'COMMON.RETRY' | translate }}</button>
  </div>
  } @else {
  <form class="flex flex-col gap-3 mt-3" (submit)="$event.preventDefault(); save()">
    @if (mine()?.hidden) {
    <p class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
      {{ 'REVIEW_FORM.HIDDEN' | translate }}
      @if (mine()?.hiddenReason; as reason) { <span class="block mt-1">{{ 'REVIEW_FORM.HIDDEN_REASON' | translate: { reason } }}</span> }
    </p>
    }
    <app-star-picker [(value)]="rating" />
    <label class="flex flex-col gap-1 text-xs font-semibold">
      <span>{{ 'REVIEW_FORM.COMMENT' | translate }} <span class="font-normal text-muted-foreground">({{ 'COMMON.OPTIONAL' | translate }})</span></span>
      <textarea rows="3" maxlength="2000" [value]="comment()" (input)="comment.set($any($event.target).value)"
        class="border border-border rounded-xl px-3 py-2 bg-background resize-y text-sm font-normal"></textarea>
    </label>
    <app-form-error [text]="error()" />
    @if (saved()) { <p class="text-sm text-emerald-700" role="status">{{ 'REVIEW_FORM.SAVED' | translate }}</p> }
    <div class="flex flex-wrap gap-2">
      <button type="submit" [disabled]="rating() < 1 || saving()" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">
        {{ (mine() ? 'REVIEW_FORM.UPDATE' : 'REVIEW_FORM.SEND') | translate }}
      </button>
      <ng-content />
    </div>
  </form>
  }`,
})
export class ReviewForm {
  readonly target = input.required<ReviewTarget>();
  readonly done = output<OwnReview>();

  private readonly reviews = inject(ReviewsService);
  private readonly texts = inject(ErrorTexts);
  private request?: Subscription;

  protected readonly mine = signal<OwnReview | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly rating = signal(0);
  protected readonly comment = signal('');
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect((onCleanup) => {
      this.target();
      untracked(() => this.load());
      onCleanup(() => this.request?.unsubscribe());
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.request = this.reviews.mineOf(this.target()).subscribe({
      next: (review) => {
        this.mine.set(review);
        this.rating.set(review?.rating ?? 0);
        this.comment.set(review?.comment ?? '');
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loadError.set(this.texts.of(err));
        this.loading.set(false);
      },
    });
  }

  protected save(): void {
    if (this.rating() < 1 || this.saving()) return;
    const { type, id } = this.target();
    this.saving.set(true);
    this.saved.set(false);
    this.error.set('');
    this.reviews.write(type, id, this.rating(), this.comment().trim() || null).subscribe({
      next: (review) => {
        this.mine.set(review);
        this.saving.set(false);
        this.saved.set(true);
        this.done.emit(review);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.texts.of(err, { REVIEW_NOT_ALLOWED: 'REVIEW_FORM.NOT_ALLOWED', NOT_FOUND: 'REVIEW_FORM.GONE' }));
      },
    });
  }
}
