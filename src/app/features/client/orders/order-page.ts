import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { OrdersService } from '@core/services/orders.service';
import { ApiError } from '@core/api/api-error';
import { Order, TrackingEvent } from '@core/models/commerce';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { orderStatusClasses } from '@shared/utils/status-styles';
import { imageOr } from '@shared/utils/display.utils';

/** The client's order steps, in order; the order's progress lights them up to its status. */
const STEPS = ['AWAITING_PAYMENT', 'TO_SHIP', 'SHIPPED', 'DELIVERED'] as const;

/** One order: what, where to, the parcel's tracking; cancel (fully refunded) until it ships. */
@Component({
  selector: 'app-order-page',
  imports: [FormsModule, RouterLink, TranslatePipe, MadPipe, DateTimePipe],
  templateUrl: './order-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class OrderPage {
  readonly id = input.required<string>();
  private readonly orders = inject(OrdersService);
  private readonly translate = inject(TranslateService);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly cancelOpen = signal(false);
  readonly cancelReason = signal('');
  readonly cancelling = signal(false);
  readonly cancelError = signal('');

  readonly steps = STEPS;
  readonly statusClasses = orderStatusClasses;
  readonly imageOr = imageOr;

  readonly stepIndex = computed(() => {
    const s = this.order()?.status;
    return s ? STEPS.indexOf(s as (typeof STEPS)[number]) : -1;
  });
  readonly canCancel = computed(() => {
    const s = this.order()?.status;
    return s === 'AWAITING_PAYMENT' || s === 'TO_SHIP';
  });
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
        this.loadError.set(ApiError.from(e).status === 404 ? 'ORDERS.NOT_FOUND' : 'COMMON.ERROR_GENERIC');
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
        this.cancelError.set(err.code === 'ORDER_INVALID_STATUS' ? 'ORDERS.CANNOT_CANCEL' : 'COMMON.ERROR_GENERIC');
        if (err.code === 'ORDER_INVALID_STATUS') this.load();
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
