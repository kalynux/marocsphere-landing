import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  ElementRef,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import type { Stripe, StripeElements } from '@stripe/stripe-js';
import { ApiError } from '@core/api/api-error';
import { PaymentsService } from '@core/payments/payments.service';
import { FakeResult } from '@core/models/commerce';
import { Money } from '@core/models/catalog';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { environment } from '@env/environment';
import { Approx } from '@shared/components/approx';

/** What happened when the client pressed Pay. The page then reloads the booking or the order. */
export type PaymentOutcome = 'succeeded' | 'processing' | 'failed' | 'canceled';

/**
 * Pays one payment intent. With `provider` = `fake` (development only) it shows a pretend card
 * and a choice of result; with `stripe`, Stripe's Payment Element. Card details never touch
 * MarocSphere's servers: Stripe.js talks to Stripe.
 */
@Component({
  selector: 'app-payment-panel',
  imports: [TranslatePipe, MadPipe, Approx],
  templateUrl: './payment-panel.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PaymentPanel {
  readonly clientSecret = input.required<string>();
  readonly provider = input.required<string>();
  readonly amount = input.required<Money>();
  /** Where Stripe sends the browser back after a redirect (3-D Secure, some wallets). */
  readonly returnPath = input.required<string>();
  readonly paid = output<PaymentOutcome>();

  @ViewChild('stripeHost') stripeHost?: ElementRef<HTMLDivElement>;

  private readonly payments = inject(PaymentsService);
  readonly isFake = computed(() => this.provider() === 'fake');
  readonly fakeResult = signal<FakeResult>('SUCCEEDED');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly stripeReady = signal(false);
  readonly stripeMissing = computed(() => !this.isFake() && !this.payments.stripeConfigured);
  readonly fakeResults: FakeResult[] = ['SUCCEEDED', 'FAILED', 'CANCELED', 'REQUIRES_ACTION'];

  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
    effect(() => {
      const secret = this.clientSecret();
      if (!this.isFake() && this.payments.stripeConfigured) {
        // After the view exists, so the host element is there.
        queueMicrotask(() => void this.mountStripe(secret));
      }
    });
  }

  pay(): void {
    if (this.busy()) return;
    this.error.set('');
    if (this.isFake()) this.payFake();
    else void this.payStripe();
  }

  private payFake(): void {
    this.busy.set(true);
    this.payments.fakeConfirm(this.clientSecret(), this.fakeResult()).subscribe({
      next: (answer) => {
        this.busy.set(false);
        switch (answer.status) {
          case 'CAPTURED':
          case 'AUTHORIZED':
            this.paid.emit('succeeded');
            break;
          case 'CANCELLED':
            this.paid.emit('canceled');
            break;
          case 'REQUIRES_PAYMENT':
            this.error.set('PAYMENT.REQUIRES_ACTION');
            break;
          default:
            this.error.set('PAYMENT.DECLINED');
            this.paid.emit('failed');
        }
      },
      error: (err: unknown) => {
        this.busy.set(false);
        // Paid, declined or expired already: the booking or the order says which.
        if (ApiError.from(err).code === 'PAYMENT_NOT_PAYABLE') this.paid.emit('canceled');
        else this.error.set('PAYMENT.ERROR');
      },
    });
  }

  private async mountStripe(clientSecret: string): Promise<void> {
    this.stripeReady.set(false);
    const stripe = await this.payments.stripe();
    const host = this.stripeHost?.nativeElement;
    if (this.destroyed || !stripe || !host) return;
    this.stripe = stripe;
    this.elements = stripe.elements({ clientSecret, appearance: { theme: 'stripe', variables: { colorPrimary: '#B63739' } } });
    const element = this.elements.create('payment');
    element.on('ready', () => this.stripeReady.set(true));
    host.replaceChildren();
    element.mount(host);
  }

  private async payStripe(): Promise<void> {
    if (!this.stripe || !this.elements) return;
    this.busy.set(true);
    const result = await this.stripe.confirmPayment({
      elements: this.elements,
      confirmParams: { return_url: environment.siteUrl + this.returnPath() },
      redirect: 'if_required',
    });
    this.busy.set(false);
    if (result.error) {
      // Card errors carry a message written for the customer; anything else stays generic.
      this.error.set(result.error.type === 'card_error' || result.error.type === 'validation_error'
        ? result.error.message ?? 'PAYMENT.DECLINED'
        : 'PAYMENT.ERROR');
      return;
    }
    const status = result.paymentIntent?.status;
    this.paid.emit(status === 'succeeded' || status === 'requires_capture' ? 'succeeded' : 'processing');
  }
}
