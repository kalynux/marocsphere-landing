import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { OwnPlatformReview, OwnReview, ReviewToWrite } from '../models/engagement';
import { enc } from './catalog.service';

/** Reviews of artisans and guides, and of MarocSphere itself (`docs/client/reviews.md`). */
@Injectable({ providedIn: 'root' })
export class ReviewsService {
  private readonly api = inject(Api);

  /** Set after a client signs in without having reviewed MarocSphere: the rating popup opens. */
  readonly promptPlatformReview = signal(false);

  mine(query: Query = {}): Observable<Page<OwnReview>> {
    return this.api.page('/client/reviews', query);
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

  writePlatformReview(rating: number, comment: string | null): Observable<OwnPlatformReview> {
    return this.api.post('/account/platform-review', { rating, comment });
  }
}
