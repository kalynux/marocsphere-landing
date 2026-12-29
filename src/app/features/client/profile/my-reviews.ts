import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorTexts } from '@core/api/error-texts';
import { OwnReview, ReviewTarget, ReviewToWrite } from '@core/models/engagement';
import { ReviewsService } from '@core/services/reviews.service';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { ReviewForm } from '@shared/components/review-form';
import { StarRow } from '@shared/components/star-row';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { pagedList } from '@shared/utils/paged-list';
import { MyPlatformReview } from './my-platform-review';

const PAGE_SIZE = 10;

/** The people a client can still review, the reviews they wrote, and their opinion of MarocSphere. */
@Component({
  selector: 'app-my-reviews',
  imports: [RouterLink, TranslatePipe, DatePipe, FormError, ListFoot, ReviewForm, StarRow, MyPlatformReview],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'flex flex-col gap-6' },
  template: `
  <section class="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-4">
    <h2 class="font-heading font-bold text-lg">{{ 'MY_REVIEWS.TO_WRITE' | translate }}</h2>
    @if (toWriteError()) {
    <app-form-error [text]="toWriteError()" />
    <button type="button" (click)="loadToWrite()" class="self-start underline text-sm font-semibold">{{ 'COMMON.RETRY' | translate }}</button>
    } @else if (toWrite(); as people) {
      @for (p of people; track p.target.id) {
      <div class="p-4 rounded-2xl border border-border flex flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <a [routerLink]="page(p.target)" class="font-semibold hover:text-primary">{{ p.target.name }}</a>
            @if (p.lastBookingEndAt) { <p class="text-xs text-muted-foreground">{{ 'MY_REVIEWS.LAST_SESSION' | translate: { date: (p.lastBookingEndAt | msDate) } }}</p> }
          </div>
          @if (writing() !== p.target.id) {
          <button type="button" (click)="writing.set(p.target.id)" class="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">{{ 'MY_REVIEWS.WRITE' | translate }}</button>
          }
        </div>
        @if (writing() === p.target.id) {
        <app-review-form [target]="p.target" (done)="written()">
          <button type="button" (click)="writing.set(null)" class="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.CANCEL' | translate }}</button>
        </app-review-form>
        }
      </div>
      } @empty {
      <p class="text-sm text-muted-foreground">{{ 'MY_REVIEWS.NOBODY' | translate }}</p>
      }
    } @else {
    <p class="text-sm text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
    }
  </section>

  <section class="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-4">
    <h2 class="font-heading font-bold text-lg">{{ 'CLIENT_PROFILE.TAB_REVIEWS' | translate }}</h2>
    <app-form-error [text]="error()" />
    @if (list.empty()) { <p class="text-sm text-muted-foreground">{{ 'CLIENT_PROFILE.NO_REVIEWS' | translate }}</p> }
    @for (rv of list.items(); track rv.id) {
    <article class="p-4 rounded-2xl border border-border flex flex-col gap-3 text-sm">
      @if (editing() === rv.id) {
      <app-review-form [target]="rv.target" (done)="edited()">
        <button type="button" (click)="editing.set(null)" class="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'COMMON.CANCEL' | translate }}</button>
      </app-review-form>
      } @else {
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0 space-y-1">
          @if (rv.target.name) { <a [routerLink]="page(rv.target)" class="font-semibold hover:text-primary">{{ rv.target.name }}</a> }
          @else { <span class="font-semibold">{{ 'MY_REVIEWS.CLOSED_ACCOUNT' | translate }}</span> }
          <p class="flex items-center gap-2 text-[11px] text-muted-foreground"><app-star-row [rating]="rv.rating" class="text-sm" /> {{ rv.createdAt | msDate }}</p>
          @if (rv.comment) { <p class="text-muted-foreground break-words whitespace-pre-line">{{ rv.comment }}</p> }
        </div>
        <div class="flex shrink-0">
          @if (rv.target.name) {
          <button type="button" (click)="editing.set(rv.id)" class="p-2 rounded-lg hover:bg-muted" [attr.aria-label]="'MY_REVIEWS.EDIT' | translate" [title]="'MY_REVIEWS.EDIT' | translate"><iconify-icon icon="lucide:pencil"></iconify-icon></button>
          }
          <button type="button" (click)="asked.set(rv.id)" class="p-2 rounded-lg hover:bg-red-50 text-red-600" [attr.aria-label]="'CLIENT_PROFILE.DELETE' | translate" [title]="'CLIENT_PROFILE.DELETE' | translate"><iconify-icon icon="lucide:trash-2"></iconify-icon></button>
        </div>
      </div>
      @if (rv.hidden) {
      <p class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">{{ 'REVIEW_FORM.HIDDEN' | translate }}
        @if (rv.hiddenReason) { <span class="block mt-1">{{ 'REVIEW_FORM.HIDDEN_REASON' | translate: { reason: rv.hiddenReason } }}</span> }
      </p>
      }
      @if (asked() === rv.id) {
      <div class="flex flex-wrap items-center gap-2" role="alert">
        <span class="me-auto">{{ 'MY_REVIEWS.DELETE_CONFIRM' | translate }}</span>
        <button type="button" (click)="remove(rv)" [disabled]="removing()" class="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold disabled:opacity-50">{{ 'CLIENT_PROFILE.DELETE' | translate }}</button>
        <button type="button" (click)="asked.set(null)" class="px-4 py-2 rounded-xl border border-border text-xs font-semibold">{{ 'COMMON.CANCEL' | translate }}</button>
      </div>
      }
      }
    </article>
    }
    <app-list-foot [list]="list" />
  </section>

  <app-my-platform-review />`,
})
export class MyReviews implements OnInit {
  private readonly reviews = inject(ReviewsService);
  private readonly texts = inject(ErrorTexts);

  protected readonly toWrite = signal<ReviewToWrite[] | null>(null);
  protected readonly toWriteError = signal('');
  protected readonly list = pagedList<OwnReview>((page) => this.reviews.mine({ page, limit: PAGE_SIZE }));
  /** The person whose form is open, the review being changed, and the one whose deletion is asked. */
  protected readonly writing = signal<string | null>(null);
  protected readonly editing = signal<string | null>(null);
  protected readonly asked = signal<string | null>(null);
  protected readonly removing = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.loadToWrite();
    this.list.reload();
  }

  protected loadToWrite(): void {
    this.toWriteError.set('');
    this.reviews.toWrite().subscribe({
      next: (people) => this.toWrite.set(people),
      error: (err: unknown) => this.toWriteError.set(this.texts.of(err)),
    });
  }

  protected page(target: ReviewTarget): string[] {
    return [target.type === 'GUIDE' ? '/guides' : '/artisans', target.id];
  }

  protected written(): void {
    this.writing.set(null);
    this.loadToWrite();
    this.list.reload(false);
  }

  protected edited(): void {
    this.editing.set(null);
    this.list.reload(false);
  }

  protected remove(review: OwnReview): void {
    this.removing.set(true);
    this.error.set('');
    this.reviews.remove(review.id).subscribe({
      next: () => this.removed(),
      // Already gone: the lists are read again.
      error: (err: unknown) => {
        this.error.set(this.texts.of(err));
        this.removed();
      },
    });
  }

  private removed(): void {
    this.removing.set(false);
    this.asked.set(null);
    this.loadToWrite();
    this.list.reload(false);
  }
}
