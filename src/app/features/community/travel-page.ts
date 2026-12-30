import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { map } from 'rxjs';
import { Session } from '@core/auth/session';
import { TravelGroup } from '@core/models/travel-group';
import { SeoService } from '@core/seo/seo.service';
import { PlatformService } from '@core/services/platform.service';
import { TravelGroupsService } from '@core/services/travel-groups.service';
import { TravelCard } from '@shared/components/community/travel-card';
import { ListFoot } from '@shared/components/list-foot';
import { pagedList } from '@shared/utils/paged-list';
import { NotFound } from '../not-found/not-found';

/** "Who travels when I travel?" (server-rendered). `?scope=MINE`: the client's own groups. */
@Component({
  selector: 'app-travel-page',
  imports: [RouterLink, TranslatePipe, ListFoot, NotFound, TravelCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  @if (off()) { <app-not-found /> } @else {
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-6xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex flex-col gap-1 max-w-2xl">
          <h1 class="text-3xl font-heading font-bold">{{ 'TRAVEL.TITLE' | translate }}</h1>
          <p class="text-sm text-muted-foreground">{{ 'TRAVEL.SUBTITLE' | translate }}</p>
        </div>
        <a routerLink="/account/travel/new" class="px-5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2"><iconify-icon icon="lucide:plus"></iconify-icon> {{ 'TRAVEL.NEW' | translate }}</a>
      </header>
      @if (isClient()) {
      <nav class="flex gap-2 text-sm font-semibold" [attr.aria-label]="'COMMUNITY.WHICH' | translate">
        <a routerLink="/community/travel" [attr.aria-current]="mine() ? null : 'page'" class="px-4 py-2 rounded-full border" [class]="mine() ? 'border-border hover:border-primary' : 'bg-foreground text-background border-foreground'">{{ 'TRAVEL.TO_JOIN' | translate }}</a>
        <a routerLink="/community/travel" [queryParams]="{ scope: 'MINE' }" [attr.aria-current]="mine() ? 'page' : null" class="px-4 py-2 rounded-full border" [class]="mine() ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-primary'">{{ 'TRAVEL.MY_GROUPS' | translate }}</a>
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
        <iconify-icon icon="lucide:users" class="text-4xl text-muted-foreground"></iconify-icon>
        <p class="font-semibold">{{ (mine() ? 'TRAVEL.NONE_MINE' : filtered() ? 'TRAVEL.NONE_FOUND' : 'TRAVEL.NONE') | translate }}</p>
        <a routerLink="/account/travel/new" class="text-sm underline font-semibold">{{ 'TRAVEL.NEW' | translate }}</a>
      </div>
      }
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (g of list.items(); track g.id) { <li class="min-w-0"><app-travel-card [group]="g" /></li> }
      </ul>
      <app-list-foot [list]="list" />
      <p class="text-xs text-muted-foreground max-w-2xl">{{ 'TRAVEL.PRIVACY' | translate }}</p>
    </div>
  </div>
  }`,
})
export class TravelPage {
  readonly scope = input<string>();
  readonly city = input<string>();
  readonly from = input<string>();
  readonly to = input<string>();

  private readonly groups = inject(TravelGroupsService);
  private readonly platform = inject(PlatformService);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  protected readonly isClient = inject(Session).isClient;

  protected readonly mine = computed(() => this.isClient() && this.scope() === 'MINE');
  protected readonly filtered = computed(() => !!(this.city() || this.from() || this.to()));
  protected readonly list = pagedList<TravelGroup>(
    (page) =>
      this.mine()
        ? this.groups.mine().pipe(map((items) => ({ items, meta: { total: items.length, page: 1, limit: Math.max(items.length, 1), pages: 1 } })))
        : this.groups.list({ city: this.city() || undefined, from: this.from() || undefined, to: this.to() || undefined, page, limit: 24 }),
    (g) => g.id,
  );
  protected readonly off = computed(() => this.platform.communityOff() || this.list.code() === 'COMMUNITY_DISABLED');

  constructor() {
    effect(() => {
      this.mine();
      this.isClient();
      this.city();
      this.from();
      this.to();
      untracked(() => this.list.reload());
    });
    effect(() => {
      this.translate.currentLang();
      if (this.off()) return;
      this.translate.get(['TRAVEL.TITLE', 'TRAVEL.SUBTITLE']).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({ title: `${texts['TRAVEL.TITLE']} | MarocSphere`, description: texts['TRAVEL.SUBTITLE'], path: '/community/travel' });
      });
    });
  }

  protected search(city: string, from: string, to: string): void {
    void this.router.navigate(['/community/travel'], { queryParams: { city: city.trim() || null, from: from || null, to: to || null } });
  }
}
