import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Session } from '@core/auth/session';
import { ReviewsService } from '@core/services/reviews.service';
import { PlatformReviewForm } from './platform-review-form';

/**
 * "What do you think of MarocSphere?", in a window. The API decides when (`docs/client/platform-review-prompt.md`):
 * asked once per visit, and nothing is remembered here. Closing the window without sending is "later".
 */
@Component({
  selector: 'app-platform-review-prompt',
  imports: [TranslatePipe, PlatformReviewForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<dialog #window (close)="closed()" aria-labelledby="platform-review-title"
    class="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-card text-foreground p-6 shadow-2xl backdrop:bg-black/50">
    @if (open()) {
    <div class="flex items-start justify-between gap-3 mb-4">
      <div>
        <h2 id="platform-review-title" class="font-heading font-bold text-xl">{{ (sent() ? 'PLATFORM_REVIEW.THANKS' : 'PLATFORM_REVIEW.QUESTION') | translate }}</h2>
        <p class="text-sm text-muted-foreground mt-1">{{ (sent() ? 'PLATFORM_REVIEW.STATUS_PENDING' : 'PLATFORM_REVIEW.QUESTION_TEXT') | translate }}</p>
      </div>
      <button type="button" (click)="close()" [attr.aria-label]="'COMMON.CLOSE' | translate" class="w-9 h-9 shrink-0 rounded-full bg-muted flex items-center justify-center"><iconify-icon icon="lucide:x"></iconify-icon></button>
    </div>
    @if (sent()) {
    <button type="button" (click)="close()" class="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">{{ 'COMMON.CLOSE' | translate }}</button>
    } @else {
    <app-platform-review-form (done)="sent.set(true)">
      <button type="button" (click)="close()" class="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted">{{ 'PLATFORM_REVIEW.LATER' | translate }}</button>
    </app-platform-review-form>
    }
    }
  </dialog>`,
})
export class PlatformReviewPrompt {
  private readonly reviews = inject(ReviewsService);
  private readonly window = viewChild.required<ElementRef<HTMLDialogElement>>('window');
  private askedFor: string | undefined;

  protected readonly open = signal(false);
  protected readonly sent = signal(false);

  constructor() {
    const session = inject(Session);
    effect(() => {
      const id = session.isClient() ? session.user()?.id : undefined;
      if (!id || id === this.askedFor) return;
      this.askedFor = id;
      this.reviews.shouldAskForPlatformReview().subscribe({
        next: ({ ask }) => {
          if (!ask || !session.isClient()) return;
          this.sent.set(false);
          this.open.set(true);
          this.window().nativeElement.showModal();
        },
        // The question failed: the window stays closed.
        error: () => undefined,
      });
    });
  }

  protected close(): void {
    this.window().nativeElement.close();
  }

  protected closed(): void {
    if (!this.open()) return;
    this.open.set(false);
    if (!this.sent()) this.reviews.askForPlatformReviewLater().subscribe({ error: () => undefined });
  }
}
