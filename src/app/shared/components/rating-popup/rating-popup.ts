import { Component, CUSTOM_ELEMENTS_SCHEMA, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ReviewsService } from '@core/services/reviews.service';

@Component({
  selector: 'app-rating-popup',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './rating-popup.html',
  styleUrl: './rating-popup.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class RatingPopup {
  private readonly reviews = inject(ReviewsService);

  show = signal(false);
  rating = signal(0);
  comment = signal('');
  hoveredStar = signal(0);
  submitting = signal(false);
  submitted = signal(false);

  constructor() {
    // Asked for after a client signs in without having reviewed MarocSphere (login page).
    effect(() => {
      if (this.reviews.promptPlatformReview()) {
        this.reset();
        this.show.set(true);
      }
    });
  }

  setRating(value: number): void {
    this.rating.set(value);
  }

  setHovered(value: number): void {
    this.hoveredStar.set(value);
  }

  clearHovered(): void {
    this.hoveredStar.set(0);
  }

  starClass(index: number): string {
    const current = this.hoveredStar() || this.rating();
    return index <= current ? 'star-filled' : 'star-empty';
  }

  submit(): void {
    if (this.rating() === 0 || this.submitting()) return;

    this.submitting.set(true);
    this.reviews.writePlatformReview(this.rating(), this.comment().trim() || null).subscribe({
      next: () => {
        this.submitted.set(true);
        this.submitting.set(false);
        setTimeout(() => this.close(), 2000);
      },
      error: () => {
        this.submitting.set(false);
      },
    });
  }

  later(): void {
    this.close();
  }

  private close(): void {
    this.show.set(false);
    this.reviews.promptPlatformReview.set(false);
    this.reset();
  }

  private reset(): void {
    this.rating.set(0);
    this.comment.set('');
    this.hoveredStar.set(0);
    this.submitting.set(false);
    this.submitted.set(false);
  }
}
