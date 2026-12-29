import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Api, Page, Query } from '../api/api';
import { Checkout, Order, Quote } from '../models/commerce';
import { enc } from './catalog.service';

/** Checkout and the client's orders (`docs/client/cart-and-checkout.md`, `orders.md`). */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly api = inject(Api);

  /** Prices the cart for one of my addresses. `quoteId` is null when it cannot ship. */
  quote(addressId: string): Observable<Quote> {
    return this.api.post('/client/checkout/quote', { addressId });
  }

  /** One order per artisan and one payment for all of them (`201`). */
  checkout(quoteId: string): Observable<Checkout> {
    return this.api.post('/client/checkout', { quoteId });
  }

  checkoutOf(checkoutId: string): Observable<Checkout> {
    return this.api.get(`/client/checkout/${enc(checkoutId)}`);
  }

  orders(query: Query = {}): Observable<Page<Order>> {
    return this.api.page('/client/orders', query);
  }

  order(id: string): Observable<Order> {
    return this.api.get(`/client/orders/${enc(id)}`);
  }

  /** Free until it ships: everything is refunded. */
  cancel(id: string, reason?: string): Observable<Order> {
    return this.api.post(`/client/orders/${enc(id)}/cancel`, { reason: reason || null });
  }
}
