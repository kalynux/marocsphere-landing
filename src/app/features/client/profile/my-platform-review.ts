import { Component, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { OwnPlatformReview } from '@core/models/engagement';
import { ReviewsService } from '@core/services/reviews.service';
import { FormError } from '@shared/components/form-error/form-error';
import { PlatformReviewForm } from '@shared/components/platform-review-form';
import { StarRow } from '@shared/components/star-row';

/** "Your opinion of MarocSphere": where it stands with the staff, change it, delete it. */
@Component({
  selector: 'app-my-platform-review',
  imports: [TranslatePipe, FormError, PlatformReviewForm, StarRow],
  template: `
  <section class="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-4">
    <div>
      <h2 class="font-heading font-bold text-lg">{{ 'PLATFORM_REVIEW.TITLE' | translate }}</h2>
      <p class="text-sm text-muted-foreground mt-1">{{ 'PLATFORM_REVIEW.TEXT' | translate }}</p>
    </div>
    <app-form-error [text]="error()" />
    @if (loadFailed()) {
    <button type="button" (click)="load()" class="self-start underline text-sm font-semibold">{{ 'COMMON.RETRY' | translate }}</button>
    } @else if (loading()) {
    <p class="text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
    } @else {
      @if (review(); as r) {
      <div class="p-3 rounded-xl bg-muted/50 border border-border text-sm" role="status">
        <p>{{ 'PLATFORM_REVIEW.STATUS_' + r.status | translate }}</p>
        @if (r.status === 'REJECTED' && r.rejectionReason) { <p class="mt-1">{{ 'PLATFORM_REVIEW.REJECTION_REASON' | translate: { reason: r.rejectionReason } }}</p> }
      </div>
      }
      @if (review() && !editing()) {
      <div class="text-sm space-y-1"><app-star-row [rating]="review()!.rating" /><p class="text-muted-foreground whitespace-pre-line break-words">{{ review()!.comment }}</p></div>
      <div class="flex flex-wrap items-center gap-2">
        @if (asked()) {
        <span class="text-sm me-auto">{{ 'MY_REVIEWS.DELETE_CONFIRM' | translate }}</span>
        <button type="button" (click)="remove()" [disabled]="removing()" class="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold disabled:opacity-50">{{ 'CLIENT_PROFILE.DELETE' | translate }}</button>
        <button type="button" (click)="asked.set(false)" class="px-4 py-2 rounded-xl border border-border text-sm font-semibold">{{ 'COMMON.CANCEL' | translate }}</button>
        } @else {
        <button type="button" (click)="editing.set(true)" class="px-4 py-2 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'MY_REVIEWS.EDIT' | translate }}</button>
        <button type="button" (click)="asked.set(true)" class="px-4 py-2 rounded-xl text-red-600 text-sm font-semibold hover:bg-red-50">{{ 'CLIENT_PROFILE.DELETE' | translate }}</button>
        }
      </div>
      } @else {
      <app-platform-review-form [from]="review()" (done)="saved($event)">
        @if (review()) { <button type="button" (click)="editing.set(false)" class="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.CANCEL' | translate }}</button> }
      </app-platform-review-form>
      }
    }
  </section>`,
})
export class MyPlatformReview implements OnInit {
  private readonly reviews = inject(ReviewsService);
  private readonly texts = inject(ErrorTexts);

  protected readonly review = signal<OwnPlatformReview | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadFailed = signal(false);
  protected readonly editing = signal(false);
  protected readonly asked = signal(false);
  protected readonly removing = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.error.set('');
    this.reviews.myPlatformReview().subscribe({
      next: (review) => {
        this.review.set(review);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loadFailed.set(true);
        this.error.set(this.texts.of(err));
      },
    });
  }

  protected saved(review: OwnPlatformReview): void {
    this.review.set(review);
    this.editing.set(false);
  }

  protected remove(): void {
    this.removing.set(true);
    this.error.set('');
    this.reviews.removePlatformReview().subscribe({
      next: () => this.removed(),
      error: (err: unknown) => {
        if (ApiError.from(err).status === 404) return this.removed();
        this.removing.set(false);
        this.error.set(this.texts.of(err));
      },
    });
  }

  private removed(): void {
    this.removing.set(false);
    this.asked.set(false);
    this.editing.set(false);
    this.review.set(null);
  }
}
