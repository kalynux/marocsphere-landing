import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BookingsService } from '@core/services/bookings.service';
import { PaymentsService } from '@core/payments/payments.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { localeOf } from '@core/i18n/locale';
import { FormError } from '@shared/components/form-error/form-error';
import { BookingCreated, OfferingType, Slots } from '@core/models/commerce';
import { PaymentOutcome, PaymentPanel } from '@shared/components/payment-panel/payment-panel';
import { DatePipe, DurationPipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { Approx } from '@shared/components/approx';

const TYPES: Record<string, OfferingType> = { workshop: 'WORKSHOP', experience: 'EXPERIENCE', guide: 'GUIDE' };
const WINDOW_DAYS = 14;
const HALF_HOUR = 30 * 60 * 1000;
const GUIDE_MAX_PEOPLE = 15;

export interface StartChoice {
  startAt: string;
  endAt: string;
  seatsLeft: number | null;
}

/** The local date (`2027-01-15`) of an instant in a time zone. */
export function localDate(iso: string | Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

/** Adds days to a local date, by the calendar. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The start times of a private tour of `hours` hours inside the open ranges: every half hour, the
 * tour ending inside the same range, not before `earliest`. Morocco's offsets are whole hours, so
 * a half hour in UTC is a half hour on the local clock.
 */
export function tourStarts(ranges: { startAt: string; endAt: string }[], hours: number, earliest: number): StartChoice[] {
  const length = hours * 3600 * 1000;
  const out: StartChoice[] = [];
  for (const r of ranges) {
    const end = Date.parse(r.endAt);
    let t = Math.ceil(Math.max(Date.parse(r.startAt), earliest) / HALF_HOUR) * HALF_HOUR;
    for (; t + length <= end; t += HALF_HOUR) {
      out.push({ startAt: new Date(t).toISOString(), endAt: new Date(t + length).toISOString(), seatsLeft: null });
    }
  }
  return out;
}

type Stage = 'choose' | 'pay' | 'invalid';

/** Book a workshop, an experience or a private tour: pick a time, then pay to hold it. */
@Component({
  selector: 'app-book-page',
  imports: [FormsModule, RouterLink, TranslatePipe, MadPipe, DatePipe, DurationPipe, FormError, PaymentPanel, Approx],
  templateUrl: './book-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BookPage {
  readonly type = input.required<string>();
  readonly id = input.required<string>();
  private readonly bookings = inject(BookingsService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly texts = inject(ErrorTexts);

  readonly offeringType = computed<OfferingType | null>(() => TYPES[this.type()] ?? null);
  readonly from = signal('');
  readonly slots = signal<Slots | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly day = signal<string | null>(null);
  readonly start = signal<StartChoice | null>(null);
  readonly participants = signal(1);
  readonly hours = signal(1);
  readonly message = signal('');
  readonly booking = signal(false);
  readonly error = signal('');
  readonly created = signal<BookingCreated | null>(null);
  readonly stage = computed<Stage>(() => (!this.offeringType() ? 'invalid' : this.created() ? 'pay' : 'choose'));

  readonly hourly = computed(() => this.slots()?.unit === 'HOUR');
  readonly zone = computed(() => this.slots()?.timezone ?? 'Africa/Casablanca');
  readonly hourChoices = computed(() => {
    const s = this.slots();
    if (!s || !this.hourly()) return [];
    const min = s.minHours ?? 1;
    const max = Math.max(min, s.maxHours ?? min);
    return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  });

  /** Every start time in the window, before choosing a day. */
  readonly starts = computed<StartChoice[]>(() => {
    const s = this.slots();
    if (!s) return [];
    if (s.unit === 'HOUR') {
      const earliest = Date.now() + s.minNoticeHours * 3600 * 1000;
      return tourStarts(s.ranges, this.hours(), earliest);
    }
    return s.slots.filter((x) => x.seatsLeft > 0).map((x) => ({ startAt: x.startAt, endAt: x.endAt, seatsLeft: x.seatsLeft }));
  });

  readonly days = computed(() => {
    const s = this.slots();
    if (!s) return [];
    const open = new Set(this.starts().map((x) => localDate(x.startAt, this.zone())));
    const out: { date: string; open: boolean }[] = [];
    for (let d = s.from; d <= s.to; d = addDays(d, 1)) out.push({ date: d, open: open.has(d) });
    return out;
  });

  readonly startsOfDay = computed(() => {
    const day = this.day();
    return day ? this.starts().filter((x) => localDate(x.startAt, this.zone()) === day) : [];
  });

  readonly maxParticipants = computed(() => {
    const s = this.slots();
    if (!s) return 1;
    if (s.unit === 'HOUR') return GUIDE_MAX_PEOPLE;
    return Math.max(1, Math.min(this.start()?.seatsLeft ?? s.capacity, s.capacity || 1));
  });
  readonly participantChoices = computed(() => Array.from({ length: this.maxParticipants() }, (_, i) => i + 1));

  readonly total = computed(() => {
    const s = this.slots();
    if (!s) return 0;
    return s.unitPrice * (s.unit === 'HOUR' ? this.hours() : this.participants());
  });

  readonly backLink = computed(() => {
    switch (this.offeringType()) {
      case 'WORKSHOP': return ['/products', this.id()];
      case 'EXPERIENCE': return ['/experiences', this.id()];
      case 'GUIDE': return ['/guides', this.id()];
      default: return ['/marketplace'];
    }
  });

  readonly provider = computed(() => {
    const p = this.created()?.payment;
    return p ? PaymentsService.providerOf(p.clientSecret, p.provider) : 'fake';
  });

  constructor() {
    effect(() => {
      const type = this.offeringType();
      const id = this.id();
      if (type && id) this.load(localDate(new Date(), 'Africa/Casablanca'));
    });
  }

  load(from: string): void {
    const type = this.offeringType();
    if (!type) return;
    this.from.set(from);
    this.loading.set(true);
    this.loadError.set('');
    this.bookings.slots(type, this.id(), from, addDays(from, WINDOW_DAYS - 1)).subscribe({
      next: (s) => {
        this.slots.set(s);
        if (s.unit === 'HOUR' && (this.hours() < (s.minHours ?? 1) || this.hours() > (s.maxHours ?? 12))) this.hours.set(s.minHours ?? 1);
        this.loading.set(false);
        this.keepChoice();
      },
      error: (e) => {
        this.loadError.set(this.texts.of(e, { NOT_FOUND: 'BOOK.NOT_FOUND', BOOKING_NOT_BOOKABLE: 'BOOK.NOT_BOOKABLE' }));
        this.loading.set(false);
      },
    });
  }

  /** The chosen time is gone, or has fewer places: the choice starts again. */
  private reloadTimes(): void {
    this.start.set(null);
    this.load(this.from());
  }

  today(): string {
    return localDate(new Date(), 'Africa/Casablanca');
  }

  earlier(): void {
    const from = addDays(this.from(), -WINDOW_DAYS);
    this.load(from < this.today() ? this.today() : from);
  }

  later(): void {
    this.load(addDays(this.from(), WINDOW_DAYS));
  }

  pickDay(date: string): void {
    this.day.set(date);
    this.start.set(null);
  }

  pickStart(choice: StartChoice): void {
    this.start.set(choice);
    if (this.participants() > this.maxParticipants()) this.participants.set(this.maxParticipants());
  }

  setHours(hours: number): void {
    this.hours.set(Number(hours));
    this.start.set(null);
    this.keepChoice();
  }

  /** After reloading or changing the length: keep the day if it still has times, else the first open day. */
  private keepChoice(): void {
    const day = this.day();
    const days = this.days();
    if (day && days.some((d) => d.date === day && d.open)) return;
    this.day.set(days.find((d) => d.open)?.date ?? null);
    this.start.set(null);
  }

  time(iso: string): string {
    return new Intl.DateTimeFormat(localeOf(this.translate.getCurrentLang()), { timeZone: this.zone(), hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  }

  dayLabel(date: string): { weekday: string; day: string; month: string } {
    const d = new Date(`${date}T12:00:00Z`);
    const lang = localeOf(this.translate.getCurrentLang());
    return {
      weekday: new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' }).format(d),
      day: new Intl.DateTimeFormat(lang, { day: 'numeric', timeZone: 'UTC' }).format(d),
      month: new Intl.DateTimeFormat(lang, { month: 'short', timeZone: 'UTC' }).format(d),
    };
  }

  book(): void {
    const type = this.offeringType();
    const start = this.start();
    if (!type || !start || this.booking()) return;
    this.booking.set(true);
    this.error.set('');
    const hourly = this.hourly();
    this.bookings
      .book({
        offeringType: type,
        offeringId: this.id(),
        startAt: start.startAt,
        participants: this.participants(),
        hours: hourly ? this.hours() : undefined,
        message: this.message().trim() || undefined,
      })
      .subscribe({
        next: (created) => {
          this.booking.set(false);
          if (created.payment.clientSecret) this.created.set(created);
          else void this.router.navigate(['/account/bookings', created.reservation.id]);
        },
        error: (e) => {
          this.booking.set(false);
          const err = ApiError.from(e);
          this.error.set(
            this.texts.of(err, {
              BOOKING_SLOT_UNAVAILABLE: 'BOOK.SLOT_GONE',
              BOOKING_SLOT_FULL: this.translate.instant('BOOK.SLOT_FULL', { count: err.details?.['seatsLeft'] ?? 0 }) as string,
              BOOKING_NOT_BOOKABLE: 'BOOK.NOT_BOOKABLE',
              NOT_FOUND: 'BOOK.NOT_FOUND',
              VALIDATION_ERROR: 'BOOK.ERROR_FORM',
              PAYMENT_UNAVAILABLE: 'BOOK.PAYMENT_UNAVAILABLE',
            }),
          );
          if (err.code === 'BOOKING_SLOT_UNAVAILABLE' || err.code === 'BOOKING_SLOT_FULL') this.reloadTimes();
        },
      });
  }

  onPaid(outcome: PaymentOutcome): void {
    const id = this.created()?.reservation.id;
    if (!id || outcome === 'failed') return;
    void this.router.navigate(['/account/bookings', id], { queryParams: outcome === 'canceled' ? {} : { paid: 1 } });
  }
}
