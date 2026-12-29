import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { OwnPlatformReview } from '@core/models/engagement';
import { ReviewsService } from '@core/services/reviews.service';
import { FormError } from './form-error/form-error';
import { StarPicker } from './star-picker';

/** Stars and a comment about MarocSphere itself; both are needed. Other buttons go inside the tag. */
@Component({
  selector: 'app-platform-review-form',
  host: { class: 'block' },
  imports: [TranslatePipe, FormError, StarPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <form class="flex flex-col gap-3" (submit)="$event.preventDefault(); save()">
    <app-star-picker [(value)]="rating" />
    <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'PLATFORM_REVIEW.COMMENT' | translate }}
      <textarea rows="4" maxlength="2000" required [value]="comment()" (input)="comment.set($any($event.target).value)"
        class="border border-border rounded-xl px-3 py-2 bg-background resize-y text-sm font-normal"></textarea>
    </label>
    <p class="text-xs text-muted-foreground">{{ (from() ? 'PLATFORM_REVIEW.READ_AGAIN' : 'PLATFORM_REVIEW.READ_FIRST') | translate }}</p>
    <app-form-error [text]="error()" />
    <div class="flex flex-wrap gap-2">
      <button type="submit" [disabled]="!complete() || saving()" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">
        {{ (from() ? 'PLATFORM_REVIEW.UPDATE' : 'PLATFORM_REVIEW.SEND') | translate }}
      </button>
      <ng-content />
    </div>
  </form>`,
})
export class PlatformReviewForm {
  /** My review to change; none starts an empty form. */
  readonly from = input<OwnPlatformReview | null>(null);
  readonly done = output<OwnPlatformReview>();

  private readonly reviews = inject(ReviewsService);
  private readonly texts = inject(ErrorTexts);

  protected readonly rating = signal(0);
  protected readonly comment = signal('');
  protected readonly complete = computed(() => this.rating() > 0 && this.comment().trim() !== '');
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      const from = this.from();
      untracked(() => {
        this.rating.set(from?.rating ?? 0);
        this.comment.set(from?.comment ?? '');
      });
    });
  }

  protected save(): void {
    if (!this.complete() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.reviews.writePlatformReview(this.rating(), this.comment().trim()).subscribe({
      next: (review) => {
        this.saving.set(false);
        this.done.emit(review);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }
}
