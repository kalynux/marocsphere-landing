import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Stripe } from '@stripe/stripe-js';
import { Api } from '../api/api';
import { FakeResult, PaymentStatus } from '../models/commerce';
import { environment } from '@env/environment';

/**
 * Paying a booking or a checkout. The API says which provider it runs with:
 *
 * - `stripe`: Stripe's Payment Element with the `clientSecret`, confirmed by Stripe.js with this
 *   site's publishable key (the API never sends it). The webhook then moves the booking or the
 *   order, usually within seconds, so the page reloads it until it moves.
 * - `fake`: development and demos only (production refuses it): a pretend card form that sends
 *   `POST /api/public/fake-payments/confirm`; the booking or the order has moved when it answers.
 */
@Injectable({ providedIn: 'root' })
export class PaymentsService {
  private readonly api = inject(Api);
  private stripePromise: Promise<Stripe | null> | null = null;

  fakeConfirm(clientSecret: string, result?: FakeResult): Observable<{ paymentId: string; result: string; status: PaymentStatus }> {
    return this.api.post('/public/fake-payments/confirm', { clientSecret, result: result ?? null });
  }

  /** True when this build can show Stripe's form (a publishable key is set). */
  get stripeConfigured(): boolean {
    return !!environment.stripePublishableKey;
  }

  /** Loads Stripe.js once, from Stripe's servers (as Stripe requires), only when needed. */
  stripe(): Promise<Stripe | null> {
    if (!this.stripeConfigured) return Promise.resolve(null);
    this.stripePromise ??= import('@stripe/stripe-js').then((m) => m.loadStripe(environment.stripePublishableKey));
    return this.stripePromise;
  }

  /** The provider of a checkout's payment, for answers that do not name it. */
  static providerOf(clientSecret: string | null, provider: string | null | undefined): string {
    if (provider) return provider;
    return clientSecret?.startsWith('fake_') ? 'fake' : 'stripe';
  }
}
