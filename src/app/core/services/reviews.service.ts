import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { OwnPlatformReview, OwnReview, ReviewTarget, ReviewToWrite } from '../models/engagement';
import { enc } from './catalog.service';

/** Reviews of artisans and guides, and of MarocSphere itself (`docs/client/reviews.md`). */
@Injectable({ providedIn: 'root' })
export class ReviewsService {
  private readonly api = inject(Api);


  mine(query: Query = {}): Observable<Page<OwnReview>> {
    return this.api.page('/client/reviews', query);
  }

  /** My review of one artisan or guide, `null` when I wrote none. */
  mineOf(target: Pick<ReviewTarget, 'type' | 'id'>): Observable<OwnReview | null> {
    return this.mine({ targetType: target.type, targetId: target.id, limit: 1 }).pipe(map((page) => page.items[0] ?? null));
  }

  toWrite(): Observable<ReviewToWrite[]> {
    return this.api.get('/client/reviews/to-write');
  }

  write(targetType: 'ARTISAN' | 'GUIDE', targetId: string, rating: number, comment: string | null): Observable<OwnReview> {
    return this.api.post('/client/reviews', { targetType, targetId, rating, comment });
  }

  remove(id: string): Observable<null> {
    return this.api.delete(`/client/reviews/${enc(id)}`);
  }

  /** `null` when I have not reviewed MarocSphere yet. */
  myPlatformReview(): Observable<OwnPlatformReview | null> {
    return this.api.get('/account/platform-review');
  }

  writePlatformReview(rating: number, comment: string): Observable<OwnPlatformReview> {
    return this.api.post('/account/platform-review', { rating, comment });
  }

  removePlatformReview(): Observable<null> {
    return this.api.delete('/account/platform-review');
  }

  /** Whether to ask this client for a review of MarocSphere now: the API counts the 14 days. */
  shouldAskForPlatformReview(): Observable<{ ask: boolean }> {
    return this.api.get('/client/platform-review/prompt');
  }

  askForPlatformReviewLater(): Observable<unknown> {
    return this.api.post('/client/platform-review/prompt/later', {});
  }
}
