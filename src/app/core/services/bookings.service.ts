import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { BookingCreated, BookingRequest, OfferingType, Reservation, Slots } from '../models/commerce';
import { enc } from './catalog.service';

/** Workshops, experiences and private tours: slots, booking, my bookings (`docs/client/bookings.md`). */
@Injectable({ providedIn: 'root' })
export class BookingsService {
  private readonly api = inject(Api);

  /** `from` / `to` are local dates (`2027-01-15`), both included, 31 days at most. */
  slots(type: OfferingType, id: string, from?: string, to?: string): Observable<Slots> {
    return this.api.get(`/public/offerings/${type.toLowerCase()}/${enc(id)}/slots`, { from, to });
  }

  book(request: BookingRequest): Observable<BookingCreated> {
    return this.api.post('/client/reservations', request);
  }

  list(query: Query = {}): Observable<Page<Reservation>> {
    return this.api.page('/client/reservations', query);
  }

  get(id: string): Observable<Reservation> {
    return this.api.get(`/client/reservations/${enc(id)}`);
  }

  cancel(id: string, reason?: string): Observable<Reservation> {
    return this.api.post(`/client/reservations/${enc(id)}/cancel`, { reason: reason || null });
  }
}
