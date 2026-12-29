import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { BookingsService } from '@core/services/bookings.service';

import { PaymentsService } from '@core/payments/payments.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Reservation } from '@core/models/commerce';
import { ReviewTarget } from '@core/models/engagement';
import { FormError } from '@shared/components/form-error/form-error';
import { ReviewForm } from '@shared/components/review-form';
import { PaymentOutcome, PaymentPanel } from '@shared/components/payment-panel/payment-panel';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe, DurationPipe } from '@shared/pipes/date-time.pipe';
import { pollUntil } from '@shared/utils/poll-until';
import { bookingStatusClasses } from '@shared/utils/status-styles';

const ACTIVE = ['PENDING_PAYMENT', 'AWAITING_CONFIRMATION', 'CONFIRMED'];

/** One booking: where and when, pay if it waits, cancel while active, review once it is done. */
@Component({
  selector: 'app-booking-page',
  imports: [FormsModule, RouterLink, TranslatePipe, MadPipe, DurationPipe, DateTimePipe, PaymentPanel, FormError, ReviewForm],
  templateUrl: './booking-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BookingPage {
  readonly id = input.required<string>();
  private readonly bookings = inject(BookingsService);
  private readonly texts = inject(ErrorTexts);
  private readonly route = inject(ActivatedRoute);
  private poll?: Subscription;

  readonly booking = signal<Reservation | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly confirming = signal(false);

  readonly cancelOpen = signal(false);
  readonly cancelReason = signal('');
  readonly cancelling = signal(false);
  readonly cancelError = signal('');

  readonly statusClasses = bookingStatusClasses;

  readonly canPay = computed(() => this.booking()?.status === 'PENDING_PAYMENT' && !!this.booking()?.payment?.clientSecret);
  readonly canCancel = computed(() => {
    const b = this.booking();
    return !!b && ACTIVE.includes(b.status) && Date.parse(b.startAt) > Date.now();
  });
  /** What cancelling now gives back: nothing was charged, all of it, or nothing. */
  readonly cancelRefund = computed<'NOTHING_CHARGED' | 'FULL' | 'NONE'>(() => {
    const b = this.booking();
    if (!b || b.status !== 'CONFIRMED') return 'NOTHING_CHARGED';
    return b.freeCancelBy && Date.now() <= Date.parse(b.freeCancelBy) ? 'FULL' : 'NONE';
  });
  readonly provider = computed(() => {
    const p = this.booking()?.payment;
    return p ? PaymentsService.providerOf(p.clientSecret, p.provider) : 'fake';
  });
  /** Once the session is over, unless the artisan or the guide closed their account. */
  readonly reviewTarget = computed<ReviewTarget | null>(() => {
    const b = this.booking();
    return b?.status === 'COMPLETED' && b.provider.name ? b.provider : null;
  }, { equal: (a, b) => a?.id === b?.id });
  readonly providerLink = computed(() => {
    const p = this.booking()?.provider;
    return p ? [p.type === 'GUIDE' ? '/guides' : '/artisans', p.id] : null;
  });

  constructor() {
    effect(() => this.load(this.id()));
    inject(DestroyRef).onDestroy(() => this.poll?.unsubscribe());
  }

  load(id = this.id()): void {
    this.loading.set(true);
    this.loadError.set('');
    this.bookings.get(id).subscribe({
      next: (b) => {
        this.booking.set(b);
        this.loading.set(false);
        const q = this.route.snapshot.queryParamMap;
        if (b.status === 'PENDING_PAYMENT' && (q.has('paid') || q.has('redirect_status'))) this.waitForPayment();

      },
      error: (e) => {
        this.loadError.set(this.texts.of(e, { NOT_FOUND: 'BOOKINGS.NOT_FOUND' }));
        this.loading.set(false);
      },
    });
  }

  onPaid(outcome: PaymentOutcome): void {
    if (outcome === 'succeeded' || outcome === 'processing') this.waitForPayment();
    else this.load();
  }

  /** The webhook moves the booking on; until then it still says PENDING_PAYMENT. */
  private waitForPayment(): void {
    this.poll?.unsubscribe();
    this.confirming.set(true);
    this.poll = pollUntil(() => this.bookings.get(this.id()), (b) => b.status !== 'PENDING_PAYMENT').subscribe({
      next: (b) => this.booking.set(b),
      complete: () => this.confirming.set(false),
      error: () => this.confirming.set(false),
    });
  }

  cancel(): void {
    if (this.cancelling()) return;
    this.cancelling.set(true);
    this.cancelError.set('');
    this.bookings.cancel(this.id(), this.cancelReason().trim()).subscribe({
      next: (b) => {
        this.booking.set(b);
        this.cancelling.set(false);
        this.cancelOpen.set(false);
      },
      error: (e) => {
        this.cancelling.set(false);
        const err = ApiError.from(e);
        this.cancelError.set(this.texts.of(err, { BOOKING_INVALID_STATUS: 'BOOKINGS.CANNOT_CANCEL', PAYMENT_UNAVAILABLE: 'PAYMENT.UNAVAILABLE_TRY_LATER' }));
        if (err.code === 'BOOKING_INVALID_STATUS' || err.code === 'CONFLICT') this.load();
      },
    });
  }

  addressLine(b: Reservation): string {
    const a = b.meetingAddress;
    if (!a) return '';
    return [a.line1, a.line2, [a.postalCode, a.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  }
}
