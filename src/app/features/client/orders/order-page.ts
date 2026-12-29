import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { OrdersService } from '@core/services/orders.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { Order, TrackingEvent } from '@core/models/commerce';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { ReviewTarget } from '@core/models/engagement';
import { FormError } from '@shared/components/form-error/form-error';
import { Photo } from '@shared/components/photo';
import { ReviewForm } from '@shared/components/review-form';
import { orderStatusClasses } from '@shared/utils/status-styles';
import { fullName } from '@shared/utils/display.utils';

/** The client's order steps, in order; the order's progress lights them up to its status. */
const STEPS = ['AWAITING_PAYMENT', 'TO_SHIP', 'SHIPPED', 'DELIVERED'] as const;

/** One order: what, where to, the parcel's tracking; cancel (fully refunded) until it ships. */
@Component({
  selector: 'app-order-page',
  imports: [FormsModule, RouterLink, TranslatePipe, MadPipe, DateTimePipe, FormError, Photo, ReviewForm],
  templateUrl: './order-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class OrderPage {
  readonly id = input.required<string>();
  private readonly orders = inject(OrdersService);
  private readonly translate = inject(TranslateService);
  private readonly texts = inject(ErrorTexts);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly cancelOpen = signal(false);
  readonly cancelReason = signal('');
  readonly cancelling = signal(false);
  readonly cancelError = signal('');

  readonly steps = STEPS;
  readonly statusClasses = orderStatusClasses;
  readonly artisanName = computed(() => {
    const a = this.order()?.artisan;
    return a?.firstName ? fullName(a.firstName, a.lastName) : null;
  });
  /** Once the parcel is there, unless the artisan closed their account. */
  readonly reviewTarget = computed<ReviewTarget | null>(() => {
    const o = this.order();
    const name = this.artisanName();
    return o?.status === 'DELIVERED' && name ? { type: 'ARTISAN', id: o.artisan.id, name } : null;
  }, { equal: (a, b) => a?.id === b?.id });
  /** The parcel arrived damaged, is lost or came back: there are no returns, support decides. */
  readonly supportHelps = computed(() => ['DELIVERED', 'DELIVERY_FAILED', 'RETURNED'].includes(this.order()?.status ?? ''));

  readonly stepIndex = computed(() => {
    const s = this.order()?.status;
    return s ? STEPS.indexOf(s as (typeof STEPS)[number]) : -1;
  });
  /** Not before it is paid: an order nobody pays is dropped by itself. */
  readonly canCancel = computed(() => this.order()?.status === 'TO_SHIP');
  readonly canPay = computed(() => this.order()?.status === 'AWAITING_PAYMENT' && !!this.order()?.clientSecret);
  /** Newest first. */
  readonly events = computed<TrackingEvent[]>(() =>
    [...(this.order()?.tracking?.events ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
  );

  constructor() {
    effect(() => this.load(this.id()));
  }

  load(id = this.id()): void {
    this.loading.set(true);
    this.loadError.set('');
    this.orders.order(id).subscribe({
      next: (o) => {
        this.order.set(o);
        this.loading.set(false);
      },
      error: (e) => {
        this.loadError.set(this.texts.of(e, { NOT_FOUND: 'ORDERS.NOT_FOUND' }));
        this.loading.set(false);
      },
    });
  }

  cancel(): void {
    if (this.cancelling()) return;
    this.cancelling.set(true);
    this.cancelError.set('');
    this.orders.cancel(this.id(), this.cancelReason().trim()).subscribe({
      next: (o) => {
        this.order.set(o);
        this.cancelling.set(false);
        this.cancelOpen.set(false);
      },
      error: (e) => {
        this.cancelling.set(false);
        const err = ApiError.from(e);
        this.cancelError.set(this.texts.of(err, { ORDER_INVALID_STATUS: 'ORDERS.CANNOT_CANCEL', PAYMENT_UNAVAILABLE: 'PAYMENT.UNAVAILABLE_TRY_LATER' }));
        if (err.code === 'ORDER_INVALID_STATUS' || err.code === 'CONFLICT') this.load();
      },
    });
  }

  countryName(code: string): string {
    try {
      return new Intl.DisplayNames([this.translate.getCurrentLang() || 'fr'], { type: 'region' }).of(code) ?? code;
    } catch {
      return code;
    }
  }
}
