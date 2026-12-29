import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BookingsService } from '@core/services/bookings.service';
import { Reservation, ReservationStatus } from '@core/models/commerce';
import { ListFoot } from '@shared/components/list-foot';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { pagedList } from '@shared/utils/paged-list';
import { bookingStatusClasses } from '@shared/utils/status-styles';

const PAGE_SIZE = 10;

export type BookingFilter = 'ALL' | 'TO_PAY' | 'WAITING' | 'UPCOMING' | 'PAST' | 'CANCELLED';

/** What each filter asks the API for. */
const FILTERS: Record<BookingFilter, ReservationStatus | undefined> = {
  ALL: undefined,
  TO_PAY: 'PENDING_PAYMENT',
  WAITING: 'AWAITING_CONFIRMATION',
  UPCOMING: 'CONFIRMED',
  PAST: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

/** My bookings: workshops, experiences and private tours, newest first. */
@Component({
  selector: 'app-bookings-page',
  imports: [RouterLink, TranslatePipe, MadPipe, DateTimePipe, ListFoot],
  templateUrl: './bookings-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BookingsPage implements OnInit {
  private readonly bookings = inject(BookingsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly filters = Object.keys(FILTERS) as BookingFilter[];
  readonly filter = signal<BookingFilter>('ALL');
  readonly list = pagedList<Reservation>((page) =>
    this.bookings.list({ page, limit: PAGE_SIZE, status: FILTERS[this.filter()], sort: this.filter() === 'UPCOMING' ? 'start_asc' : 'newest' }),
  );
  readonly statusClasses = bookingStatusClasses;

  ngOnInit(): void {
    const f = this.route.snapshot.queryParamMap.get('filter') as BookingFilter | null;
    if (f && f in FILTERS) this.filter.set(f);
    this.list.reload();
  }

  setFilter(f: BookingFilter): void {
    if (f === this.filter()) return;
    this.filter.set(f);
    void this.router.navigate([], { queryParams: { filter: f === 'ALL' ? null : f }, queryParamsHandling: 'merge', replaceUrl: true });
    this.list.reload();
  }

  icon(r: Reservation): string {
    return r.offeringType === 'GUIDE' ? 'lucide:map' : r.offeringType === 'WORKSHOP' ? 'lucide:hammer' : 'lucide:compass';
  }
}
