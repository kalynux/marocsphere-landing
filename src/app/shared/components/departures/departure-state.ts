import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Departure } from '@core/models/departure';
import { DatePipe } from '@shared/pipes/date-time.pipe';

/** How far a departure is from leaving: who is in, and how many are still needed. */
@Component({
  selector: 'app-departure-state',
  imports: [TranslatePipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2 text-sm' },
  template: `@let d = departure();
    <span class="flex flex-wrap items-center justify-between gap-2">
      <span class="px-2 py-0.5 rounded-full text-xs font-semibold" [class]="d.status === 'CONFIRMED' && !d.past ? 'bg-green-100 text-green-800' : 'bg-muted'">{{ label() | translate }}</span>
      @if (d.status === 'CONFIRMED' && !d.past && full()) { <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-muted">{{ 'DEPARTURES.FULL' | translate }}</span> }
      <span class="text-xs text-muted-foreground">{{ 'DEPARTURES.PEOPLE' | translate: { count: d.peopleCount, min: d.minPeople, total: d.maxPeople } }}</span>
    </span>
    @if (d.status === 'OPEN' && !d.past) {
    <span class="h-2 rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuemin="0" [attr.aria-valuemax]="d.minPeople" [attr.aria-valuenow]="d.peopleCount" [attr.aria-label]="'DEPARTURES.STILL_NEEDED' | translate: { count: missing() }"><span class="block h-full bg-primary" [style.width.%]="(d.peopleCount / d.minPeople) * 100"></span></span>
    <span class="text-xs text-muted-foreground">{{ 'DEPARTURES.STILL_NEEDED' | translate: { count: missing() } }} {{ 'DEPARTURES.UNTIL' | translate: { date: (d.decideBy | msDate) } }}</span>
    }`,
})
export class DepartureState {
  readonly departure = input.required<Departure>();
  protected readonly missing = computed(() => Math.max(this.departure().minPeople - this.departure().peopleCount, 0));
  protected readonly full = computed(() => this.departure().peopleCount >= this.departure().maxPeople);
  protected readonly label = computed(() => {
    const d = this.departure();
    if (d.status === 'CANCELLED') return 'DEPARTURES.CANCELLED';
    if (d.past) return 'DEPARTURES.OVER';
    return d.status === 'CONFIRMED' ? 'DEPARTURES.CONFIRMED' : 'DEPARTURES.OPEN';
  });
}
