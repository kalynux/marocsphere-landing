import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { map } from 'rxjs';
import { Session } from '@core/auth/session';
import { Departure } from '@core/models/departure';
import { SeoService } from '@core/seo/seo.service';
import { DeparturesService } from '@core/services/departures.service';
import { DepartureCard } from '@shared/components/departures/departure-card';
import { ListFoot } from '@shared/components/list-foot';
import { pagedList } from '@shared/utils/paged-list';

/** The departures to come (server-rendered). `?scope=MINE`: those the client is in. */
@Component({
  selector: 'app-departures-page',
  imports: [RouterLink, TranslatePipe, DepartureCard, ListFoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-6xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <header class="flex flex-col gap-1 max-w-2xl">
        <h1 class="text-3xl font-heading font-bold">{{ 'DEPARTURES.TITLE' | translate }}</h1>
        <p class="text-sm text-muted-foreground">{{ 'DEPARTURES.SUBTITLE' | translate }}</p>
      </header>
      @if (isClient()) {
      <nav class="flex gap-2 text-sm font-semibold" [attr.aria-label]="'DEPARTURES.TITLE' | translate">
        <a routerLink="/departures" [attr.aria-current]="mine() ? null : 'page'" class="px-4 py-2 rounded-full border" [class]="mine() ? 'border-border hover:border-primary' : 'bg-foreground text-background border-foreground'">{{ 'DEPARTURES.TO_COME' | translate }}</a>
        <a routerLink="/departures" [queryParams]="{ scope: 'MINE' }" [attr.aria-current]="mine() ? 'page' : null" class="px-4 py-2 rounded-full border" [class]="mine() ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-primary'">{{ 'DEPARTURES.MINE' | translate }}</a>
      </nav>
      }
      @if (!mine()) {
      <form class="bg-card border border-border rounded-3xl p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end text-sm" (submit)="$event.preventDefault(); search(town.value, first.value, last.value)">
        <label class="flex flex-col gap-1 font-semibold min-w-0">{{ 'TRAVEL.CITY' | translate }}
          <input #town type="search" maxlength="80" [value]="city() ?? ''" [placeholder]="'TRAVEL.ANY_CITY' | translate" class="w-full min-w-0 px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
        <label class="flex flex-col gap-1 font-semibold min-w-0">{{ 'TRAVEL.FROM' | translate }}
          <input #first type="date" [value]="from() ?? ''" class="w-full min-w-0 px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
        <label class="flex flex-col gap-1 font-semibold min-w-0">{{ 'TRAVEL.TO' | translate }}
          <input #last type="date" [value]="to() ?? ''" [min]="first.value" class="w-full min-w-0 px-3 py-2.5 rounded-xl bg-background border border-border font-normal" /></label>
        <button type="submit" class="px-5 py-2.5 rounded-xl bg-foreground text-background font-semibold inline-flex items-center justify-center gap-2"><iconify-icon icon="lucide:search"></iconify-icon> {{ 'TRAVEL.SEARCH' | translate }}</button>
      </form>
      }
      @if (list.empty()) {
      <div class="p-10 rounded-3xl bg-card border border-border text-center flex flex-col items-center gap-3">
        <iconify-icon icon="lucide:calendar" class="text-4xl text-muted-foreground"></iconify-icon>
        <p class="font-semibold">{{ (mine() ? 'DEPARTURES.NONE_MINE' : filtered() ? 'DEPARTURES.NONE_FOUND' : 'DEPARTURES.NONE') | translate }}</p>
        <a routerLink="/community/travel" class="text-sm underline font-semibold">{{ 'TRAVEL.TITLE' | translate }}</a>
      </div>
      }
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (d of list.items(); track d.id) { <li class="min-w-0"><app-departure-card [departure]="d" /></li> }
      </ul>
      <app-list-foot [list]="list" />
      <p class="text-xs text-muted-foreground max-w-2xl">{{ 'DEPARTURES.NOT_INCLUDED' | translate }} {{ 'DEPARTURES.PAID_THERE' | translate }}</p>
    </div>
  </div>`,
})
export class DeparturesPage {
  readonly scope = input<string>();
  readonly city = input<string>();
  readonly from = input<string>();
  readonly to = input<string>();

  private readonly departures = inject(DeparturesService);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  protected readonly isClient = inject(Session).isClient;

  protected readonly mine = computed(() => this.isClient() && this.scope() === 'MINE');
  protected readonly filtered = computed(() => !!(this.city() || this.from() || this.to()));
  protected readonly list = pagedList<Departure>(
    (page) =>
      this.mine()
        ? this.departures.mine().pipe(map((items) => ({ items, meta: { total: items.length, page: 1, limit: Math.max(items.length, 1), pages: 1 } })))
        : this.departures.list({ city: this.city() || undefined, from: this.from() || undefined, to: this.to() || undefined, page, limit: 24 }),
    (d) => d.id,
  );

  constructor() {
    effect(() => {
      this.mine();
      this.city();
      this.from();
      this.to();
      untracked(() => this.list.reload());
    });
    effect(() => {
      this.translate.currentLang();
      this.translate.get(['DEPARTURES.TITLE', 'DEPARTURES.SUBTITLE']).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({ title: `${texts['DEPARTURES.TITLE']} | MarocSphere`, description: texts['DEPARTURES.SUBTITLE'], path: '/departures' });
      });
    });
  }

  protected search(city: string, from: string, to: string): void {
    void this.router.navigate(['/departures'], { queryParams: { city: city.trim() || null, from: from || null, to: to || null } });
  }
}
