import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { ErrorTexts } from '@core/api/error-texts';
import { PartnerMe, PriceShare, SpaceDeparture, SpaceTraveller } from '@core/models/network';
import { PartnerSpaceService } from '@core/services/partner-space.service';
import { DepartureState } from '@shared/components/departures/departure-state';
import { FormError } from '@shared/components/form-error/form-error';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';

const ERRORS: Record<string, string> = {
  DEPARTURE_NOT_YET: 'NETWORK.ERROR_NOT_YET',
  DEPARTURE_CLOSED: 'NETWORK.ERROR_NOT_YET',
  NETWORK_NOT_ACCEPTED: 'NETWORK.ERROR_NOT_ACCEPTED',
  NETWORK_RECEIPT_EXISTS: 'NETWORK.ERROR_RECEIPT',
};

/** A departure for the agency that sells it or the animator who receives it: who came, the receipts, who was paid. */
@Component({
  selector: 'app-run-departure',
  imports: [TranslatePipe, DatePipe, DepartureState, FormError, MadPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `@let d = of().departure;
    <header class="flex flex-col gap-1">
      <h2 dir="auto" class="text-xl font-heading font-bold break-words">{{ d.title }}</h2>
      <p class="text-sm text-muted-foreground">{{ d.startDate | msDate }} · <bdi>{{ d.startTime }}</bdi> · <bdi>{{ d.meetingPoint }}</bdi> · {{ d.pricePerPerson | mad }} {{ 'MARKETPLACE.PER_PERSON' | translate }}</p>
    </header>
    <app-departure-state [departure]="d" />
    <app-form-error [text]="error()" />
    @if (agency() && !of().accepted && d.status !== 'CANCELLED') {
    <div class="p-4 rounded-xl border border-primary flex flex-col items-start gap-3 text-sm">
      <p>{{ 'NETWORK.ACCEPT_TEXT' | translate }}</p>
      <button type="button" [disabled]="busy()" (click)="act(space.accept(key(), d.id))" class="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'NETWORK.ACCEPT' | translate }}</button>
    </div>
    }
    @if (of().shares.length) {
    <section class="flex flex-col gap-2 text-sm">
      <h3 class="font-semibold">{{ (agency() ? 'NETWORK.SHARES' : 'NETWORK.YOUR_SHARE') | translate }}</h3>
      <ul class="flex flex-col divide-y divide-border">
        @for (s of of().shares; track s.role) {
        <li class="py-2 flex flex-wrap items-center gap-2"><span class="me-auto">{{ 'NETWORK.ROLE_' + s.role | translate }} · {{ s.amount | mad }} {{ 'NETWORK.PER_' + s.per | translate }}</span>
          @if (s.paidOn) { <span class="font-semibold">{{ 'NETWORK.PAID_ON' | translate: { date: (s.paidOn | msDate) } }}</span> }
          @if (agency() && payable(s)) { <button type="button" [disabled]="busy()" (click)="act(space.paid(key(), d.id, s.role, s.paidOn ? null : today()))" class="px-3 py-1.5 rounded-lg border border-border font-semibold">{{ (s.paidOn ? 'NETWORK.NOT_PAID' : 'NETWORK.PAID_TODAY') | translate }}</button> }
        </li>
        }
      </ul>
    </section>
    }
    <section class="flex flex-col gap-2 text-sm">
      <h3 class="font-semibold">{{ 'NETWORK.TRAVELLERS' | translate: { count: of().people } }}</h3>
      <ul class="flex flex-col divide-y divide-border">
        @for (t of of().travellers; track t.seatId) {
        <li class="py-3 flex flex-col gap-2">
          <p class="font-semibold"><bdi>{{ t.name ?? '—' }}</bdi> · {{ 'NETWORK.PEOPLE' | translate: { count: t.people } }}</p>
          @if (today() >= d.startDate && d.status === 'CONFIRMED') {
          <div class="flex flex-wrap items-center gap-2">
            <label class="flex items-center gap-2">{{ 'NETWORK.PRESENT' | translate }}
              <select [disabled]="busy()" (change)="mark(t, $any($event.target).value)" class="px-3 py-2 rounded-lg bg-background border border-border">
                <option value="" [selected]="t.present === null">—</option>
                @for (n of counts(t); track n) { <option [value]="n" [selected]="t.present === n">{{ n }}</option> }
              </select></label>
            @if (agency() && of().accepted && !t.receipt && t.present !== 0) {
            <button type="button" [disabled]="busy()" (click)="act(space.receipt(key(), d.id, t.seatId, t.present ?? t.people))" class="px-3 py-2 rounded-lg bg-primary text-primary-foreground font-semibold disabled:opacity-50">{{ 'NETWORK.RECEIPT_FOR' | translate: { total: ((t.present ?? t.people) * d.pricePerPerson | mad) } }}</button>
            }
          </div>
          }
          @if (t.receipt; as r) {
          <p class="flex flex-wrap items-center gap-2"><span><bdi>{{ r.number }}</bdi> · {{ r.total | mad }}</span> <button type="button" (click)="cancelling.set(r.id)" class="underline">{{ 'NETWORK.CANCEL_RECEIPT' | translate }}</button></p>
          @if (cancelling() === r.id) {
          <form (submit)="$event.preventDefault(); cancel(r.id, reason.value)" class="flex flex-wrap gap-2">
            <input #reason required maxlength="1000" dir="auto" [attr.aria-label]="'NETWORK.WHY' | translate" [placeholder]="'NETWORK.WHY' | translate" class="grow px-3 py-2 rounded-lg bg-background border border-border" />
            <button type="submit" [disabled]="busy()" class="px-3 py-2 rounded-lg border border-border font-semibold">{{ 'NETWORK.CANCEL_RECEIPT' | translate }}</button>
          </form>
          }
          }
        </li>
        } @empty { <li class="py-2 text-muted-foreground">{{ 'NETWORK.NOBODY' | translate }}</li> }
      </ul>
      @for (r of of().cancelledReceipts; track r.id) { <p class="text-xs text-muted-foreground"><s><bdi>{{ r.number }}</bdi></s> · <span dir="auto">{{ r.cancelReason }}</span></p> }
    </section>`,
})
export class RunDeparture {
  readonly of = input.required<SpaceDeparture>();
  readonly me = input.required<PartnerMe>();
  readonly key = input.required<string>();
  readonly changed = output<void>();

  protected readonly space = inject(PartnerSpaceService);
  private readonly texts = inject(ErrorTexts);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly cancelling = signal('');
  protected readonly agency = computed(() => this.me().kind === 'AGENCY');

  /** In Morocco, `2027-03-14`. */
  protected today(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date());
  }

  protected payable(s: PriceShare): boolean {
    return this.of().accepted && s.role !== 'AGENCY' && s.amount > 0 && this.of().departure.status === 'CONFIRMED' && this.today() >= this.of().departure.startDate;
  }

  protected counts(t: SpaceTraveller): number[] {
    return Array.from({ length: t.people + 1 }, (_, i) => i);
  }

  protected mark(t: SpaceTraveller, value: string): void {
    if (value) this.act(this.space.presence(this.key(), this.of().departure.id, t.seatId, +value));
  }

  protected cancel(receiptId: string, reason: string): void {
    if (reason.trim()) this.act(this.space.cancelReceipt(this.key(), receiptId, reason.trim()));
  }

  protected act(call: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.cancelling.set('');
        this.changed.emit();
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.texts.of(err, ERRORS));
      },
    });
  }
}
