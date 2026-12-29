import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { OrdersService } from '@core/services/orders.service';
import { PaymentsService } from '@core/payments/payments.service';
import { Checkout } from '@core/models/commerce';
import { PaymentOutcome, PaymentPanel } from '@shared/components/payment-panel/payment-panel';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { pollUntil } from '@shared/utils/poll-until';
import { ErrorTexts } from '@core/api/error-texts';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';

type Stage = 'loading' | 'pay' | 'confirming' | 'paid' | 'closed' | 'error';

/** Checkout, step 2: pay the orders of one checkout, then wait for the payment to land. */
@Component({
  selector: 'app-pay-checkout',
  imports: [RouterLink, TranslatePipe, MadPipe, DateTimePipe, FormError, PaymentPanel, Photo],
  templateUrl: './pay-checkout.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PayCheckout {
  readonly checkoutId = input.required<string>();
  private readonly orders = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly texts = inject(ErrorTexts);

  readonly checkout = signal<Checkout | null>(null);
  readonly stage = signal<Stage>('loading');
  readonly provider = computed(() => {
    const p = this.checkout()?.payment;
    return p ? PaymentsService.providerOf(p.clientSecret, p.provider) : 'fake';
  });
  readonly loadError = signal('');

  constructor() {
    effect(() => {
      const id = this.checkoutId();
      // Back from a Stripe redirect (3-D Secure): the result is on its way through the webhook.
      const back = this.route.snapshot.queryParamMap.has('redirect_status');
      this.load(id, back);
    });
  }

  load(id = this.checkoutId(), waitForPayment = false): void {
    this.stage.set('loading');
    this.orders.checkoutOf(id).subscribe({
      next: (c) => {
        this.checkout.set(c);
        this.stage.set(this.stageOf(c));
        if (waitForPayment && this.stage() === 'pay') this.onPaid('processing');
      },
      error: (err: unknown) => {
        this.loadError.set(this.texts.of(err, { NOT_FOUND: 'ORDERS.NOT_FOUND' }));
        this.stage.set('error');
      },
    });
  }

  onPaid(outcome: PaymentOutcome): void {
    if (outcome === 'failed' || outcome === 'canceled') {
      // The same payment can be tried again; reload to show its state.
      this.load();
      return;
    }
    this.stage.set('confirming');
    pollUntil(() => this.orders.checkoutOf(this.checkoutId()), (c) => this.stageOf(c) !== 'pay').subscribe({
      next: (c) => this.checkout.set(c),
      complete: () => {
        const c = this.checkout();
        this.stage.set(c ? this.stageOf(c) : 'error');
        // Still unpaid after waiting: say it is being processed rather than failing.
        if (this.stage() === 'pay' && outcome === 'processing') this.stage.set('confirming');
      },
      error: () => this.stage.set('confirming'),
    });
  }

  private stageOf(c: Checkout): Stage {
    if (c.payment.status === 'CAPTURED' || c.payment.status === 'AUTHORIZED' || c.orders.some((o) => o.paymentStatus === 'PAID')) return 'paid';
    if (c.orders.every((o) => o.status === 'CANCELLED') || c.payment.status === 'CANCELLED') return 'closed';
    return c.payment.clientSecret ? 'pay' : 'closed';
  }
}
