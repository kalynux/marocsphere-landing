import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Departure } from '@core/models/departure';
import { Approx } from '@shared/components/approx';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { DepartureState } from './departure-state';

/** A departure in a list: where, when, with whom, the price, and whether it leaves. */
@Component({
  selector: 'app-departure-card',
  imports: [RouterLink, TranslatePipe, Approx, DatePipe, DepartureState, MadPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block h-full' },
  template: `@let d = departure();
    <a [routerLink]="['/departures', d.id]" class="h-full bg-card border border-border rounded-3xl p-5 flex flex-col gap-3 shadow-sm hover:border-primary">
      <span class="flex items-start justify-between gap-3 text-xs font-semibold">
        <span class="inline-flex items-center gap-1.5 text-primary min-w-0"><iconify-icon icon="lucide:map-pin" class="shrink-0"></iconify-icon><bdi class="truncate">{{ d.city }}</bdi></span>
        <span class="shrink-0 px-2 py-0.5 rounded-full bg-muted">{{ 'DEPARTURES.BY_' + d.host.type | translate }}</span>
      </span>
      <span dir="auto" class="font-heading font-bold text-lg break-words">{{ d.title }}</span>
      <span class="text-sm flex items-center gap-1.5"><iconify-icon icon="lucide:calendar" class="shrink-0"></iconify-icon>{{ d.startDate | msDate }}@if (d.endDate !== d.startDate) { – {{ d.endDate | msDate }} }</span>
      @if (d.host.name) { <span class="text-sm text-muted-foreground flex items-center gap-1.5"><iconify-icon icon="lucide:user-check" class="shrink-0"></iconify-icon><bdi class="break-words min-w-0">{{ d.host.name }}</bdi></span> }
      <span class="mt-auto pt-3 border-t border-border flex flex-col gap-3">
        <span class="font-bold text-sm">{{ d.pricePerPerson | mad }} <span class="text-xs font-normal text-muted-foreground">{{ 'MARKETPLACE.PER_PERSON' | translate }}</span> <app-approx [of]="d.pricePerPerson" /></span>
        <app-departure-state [departure]="d" />
      </span>
    </a>`,
})
export class DepartureCard {
  readonly departure = input.required<Departure>();
}
