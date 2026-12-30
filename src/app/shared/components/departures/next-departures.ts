import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Departure } from '@core/models/departure';
import { DeparturesService } from '@core/services/departures.service';
import { DepartureCard } from './departure-card';

/** The next departures of a guide or a cooperative, or of everyone on the home page. Nothing at all when there is none. */
@Component({
  selector: 'app-next-departures',
  imports: [RouterLink, TranslatePipe, DepartureCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block empty:hidden' },
  template: `@if (next().length) {
    <section class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex flex-col gap-1 max-w-2xl">
          <h2 class="font-heading font-bold" [class]="everyone() ? 'text-2xl lg:text-3xl' : 'text-xl'">{{ 'DEPARTURES.TITLE' | translate }}</h2>
          <p class="text-sm text-muted-foreground">{{ 'DEPARTURES.SUBTITLE' | translate }}</p>
        </div>
        @if (everyone()) { <a routerLink="/departures" class="text-sm font-semibold underline">{{ 'DEPARTURES.SEE_ALL' | translate }}</a> }
      </div>
      <ul class="grid gap-4 sm:grid-cols-2" [class.lg:grid-cols-3]="!guideId()">
        @for (d of next(); track d.id) { <li class="min-w-0"><app-departure-card [departure]="d" /></li> }
      </ul>
    </section>
  }`,
})
export class NextDepartures {
  readonly guideId = input<string>();
  readonly cooperativeId = input<string>();

  private readonly departures = inject(DeparturesService);
  protected readonly everyone = computed(() => !this.guideId() && !this.cooperativeId());
  protected readonly next = signal<Departure[]>([]);

  constructor() {
    effect((onCleanup) => {
      const query = { guideId: this.guideId(), cooperativeId: this.cooperativeId(), page: 1, limit: untracked(this.everyone) ? 3 : 12 };
      // What the request itself reads (the session) must not start it again.
      const reading = untracked(() => this.departures.list(query).subscribe({ next: ({ items }) => this.next.set(items), error: () => this.next.set([]) }));
      onCleanup(() => reading.unsubscribe());
    });
  }
}
