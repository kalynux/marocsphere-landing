import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DeparturesService } from '@core/services/departures.service';
import { DepartureState } from '@shared/components/departures/departure-state';
import { DatePipe } from '@shared/pipes/date-time.pipe';
import { valueOf } from '@shared/utils/resource';

/** On the client's home: the group departure they leave with next, or the one that waits for their review. Nothing without one. */
@Component({
  selector: 'app-next-departure',
  imports: [RouterLink, TranslatePipe, DatePipe, DepartureState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (shown(); as d) {
    <a [routerLink]="['/departures', d.id]" class="flex flex-col gap-2 p-3 text-xs hover:bg-muted">
      <span class="flex items-center gap-2 font-bold"><iconify-icon icon="lucide:calendar-check" class="text-primary shrink-0"></iconify-icon>{{ (d.past ? 'NETWORK.HOW_WAS_IT' : 'DEPARTURES.NEXT') | translate }}</span>
      <span dir="auto" class="font-semibold break-words">{{ d.title }}</span>
      <span class="text-muted-foreground">{{ d.startDate | msDate }} · <bdi>{{ d.startTime }}</bdi> · <bdi>{{ d.city }}</bdi></span>
      @if (!d.past) { <app-departure-state [departure]="d" /> }
      @if (d.mine?.askedToConfirm) { <strong class="text-primary">{{ 'DEPARTURES.STILL_COMING' | translate }}</strong> }
    </a>
    }`,
})
export class NextDeparture {
  private readonly departures = inject(DeparturesService);
  private readonly read = rxResource({ stream: () => this.departures.mine() });
  protected readonly shown = computed(() => {
    const mine = (valueOf(this.read) ?? []).filter((d) => d.status !== 'CANCELLED' && (d.mine?.status === 'JOINED' || d.mine?.status === 'WAITING'));
    const next = mine.filter((d) => !d.past).sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    return next ?? mine.find((d) => d.mine?.reviewable && !d.mine.review) ?? null;
  });
}
