import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BookingsService } from '@core/services/bookings.service';
import { Reservation, ReservationStatus } from '@core/models/commerce';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { bookingStatusClasses } from '@shared/utils/status-styles';

const PAGE_SIZE = 10;

export type BookingFilter = 'ALL' | 'UPCOMING' | 'TO_PAY' | 'PAST' | 'CANCELLED';

/** What each filter asks the API for: one status, or none and the client sorts. */
const FILTERS: Record<BookingFilter, ReservationStatus | undefined> = {
  ALL: undefined,
  UPCOMING: 'CONFIRMED',
  TO_PAY: 'PENDING_PAYMENT',
  PAST: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

/** My bookings: workshops, experiences and private tours, newest first. */
@Component({
  selector: 'app-bookings-page',
  imports: [RouterLink, TranslatePipe, MadPipe, DateTimePipe],
  templateUrl: './bookings-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BookingsPage implements OnInit {
  private readonly bookings = inject(BookingsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly filters = Object.keys(FILTERS) as BookingFilter[];
  readonly filter = signal<BookingFilter>('ALL');
  readonly items = signal<Reservation[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly statusClasses = bookingStatusClasses;

  ngOnInit(): void {
    const f = this.route.snapshot.queryParamMap.get('filter') as BookingFilter | null;
    if (f && f in FILTERS) this.filter.set(f);
    this.load(1);
  }

  setFilter(f: BookingFilter): void {
    if (f === this.filter()) return;
    this.filter.set(f);
    void this.router.navigate([], { queryParams: { filter: f === 'ALL' ? null : f }, queryParamsHandling: 'merge', replaceUrl: true });
    this.load(1);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(false);
    const status = FILTERS[this.filter()];
    this.bookings
      .list({ page, limit: PAGE_SIZE, status, sort: this.filter() === 'UPCOMING' ? 'start_asc' : 'newest' })
      .subscribe({
        next: (res) => {
          this.items.set(page === 1 ? res.items : [...this.items(), ...res.items]);
          this.total.set(res.meta.total);
          this.page.set(res.meta.page);
          this.pages.set(res.meta.pages);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }

  more(): void {
    if (this.page() < this.pages()) this.load(this.page() + 1);
  }

  icon(r: Reservation): string {
    return r.offeringType === 'GUIDE' ? 'lucide:map' : r.offeringType === 'WORKSHOP' ? 'lucide:hammer' : 'lucide:compass';
  }
}
