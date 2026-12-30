import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api } from '../api/api';

export type ReportItemType = 'PRODUCT' | 'EXPERIENCE' | 'ARTISAN' | 'GUIDE' | 'REVIEW' | 'MESSAGE' | 'POST' | 'TRIP' | 'TRIP_MESSAGE';

export const REPORT_REASONS = [
  'SCAM', 'FALSE_INFORMATION', 'COUNTERFEIT', 'OFFENSIVE', 'SEXUAL_OR_VIOLENT', 'PAYMENT_OUTSIDE', 'SPAM', 'OTHER',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Tells the MarocSphere team that something is wrong (`docs/client/reports.md`). */
@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly api = inject(Api);

  report(itemType: ReportItemType, itemId: string, reason: ReportReason, note: string | null): Observable<unknown> {
    return this.api.post('/account/reports', { itemType, itemId, reason, note });
  }
}
