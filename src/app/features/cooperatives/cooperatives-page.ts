import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { CRAFTS, Craft } from '@core/models/catalog';
import { CooperativeCard } from '@core/models/cooperative';
import { SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { Photo } from '@shared/components/photo';
import { PlacesMap } from '@shared/components/places-map';
import { LocalTextPipe } from '@shared/pipes/local-text.pipe';
import { craftLabelKey } from '@shared/utils/catalog-labels';
import { pagedList } from '@shared/utils/paged-list';
import { routeStops } from '@shared/utils/place-route';

const PAGE = 24;

/** The cooperatives that have a page, on a map and as cards (server-rendered). */
@Component({
  selector: 'app-cooperatives-page',
  imports: [RouterLink, TranslatePipe, FormError, ListFoot, LocalTextPipe, Photo, PlacesMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
  <div class="min-h-full w-full bg-background text-foreground font-sans">
    <div class="max-w-6xl mx-auto px-4 lg:px-8 py-8 flex flex-col gap-6">
      <header class="flex flex-col gap-1">
        <h1 class="text-3xl font-heading font-bold">{{ 'COOPERATIVES.TITLE' | translate }}</h1>
        <p class="text-sm text-muted-foreground max-w-2xl">{{ 'COOPERATIVES.SUBTITLE' | translate }}</p>
      </header>
      <label class="flex flex-col gap-1 text-xs font-semibold text-muted-foreground w-full sm:w-64">
        {{ 'COOPERATIVES.CRAFT' | translate }}
        <select class="px-3 py-2 rounded-xl bg-card border border-border text-sm text-foreground" (change)="choose($any($event.target).value)">
          <option value="" [selected]="!craft()">{{ 'MARKETPLACE.ALL' | translate }}</option>
          @for (c of crafts; track c) { <option [value]="c" [selected]="c === craft()">{{ craftLabelKey(c) | translate }}</option> }
        </select>
      </label>
      @if (pins().length) {
      <app-places-map dots [stops]="pins()" action="COOPERATIVES.OPEN" (opened)="router.navigate(['/cooperatives', $event.refId])" class="h-72 rounded-3xl overflow-hidden border border-border" />
      }
      @if (list.error()) { <app-form-error [text]="list.error()" /> }
      @if (list.empty()) { <p class="p-10 text-center text-muted-foreground">{{ 'COOPERATIVES.NONE' | translate }}</p> }
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (c of list.items(); track c.id) {
        <li>
          <a [routerLink]="['/cooperatives', c.id]" class="h-full bg-card border border-border rounded-3xl overflow-hidden shadow-sm flex flex-col hover:border-primary">
            @if (c.cover; as cover) { <app-photo [sizes]="cover" [url]="cover.full.url" class="aspect-[2/1] bg-muted" /> }
            <span class="p-5 flex flex-col gap-1.5">
              <span class="font-heading font-bold text-lg">{{ c.name }}</span>
              <span class="text-xs text-muted-foreground flex items-center gap-1"><iconify-icon icon="lucide:map-pin"></iconify-icon> {{ c.city }} · {{ 'COOPERATIVES.ARTISANS_COUNT' | translate: { count: c.artisanCount } }}</span>
              @if (c.verified) { <span class="text-xs font-semibold text-green-700 flex items-center gap-1"><iconify-icon icon="lucide:shield-check"></iconify-icon> {{ 'COOPERATIVES.HAS_VERIFIED' | translate }}</span> }
              <span class="text-sm text-muted-foreground line-clamp-3">{{ c.story | msLocal }}</span>
              <span class="flex flex-wrap gap-1.5 text-xs">@for (craft of c.crafts; track craft) { <span class="px-2 py-1 rounded-lg bg-muted">{{ craftLabelKey(craft) | translate }}</span> }</span>
            </span>
          </a>
        </li>
        }
      </ul>
      <app-list-foot [list]="list" />
    </div>
  </div>`,
})
export class CooperativesPage {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  protected readonly router = inject(Router);

  protected readonly crafts = CRAFTS;
  protected readonly craftLabelKey = craftLabelKey;
  protected readonly craft = signal<Craft | ''>('');
  protected readonly list = pagedList<CooperativeCard>((page) => this.catalog.cooperativePages({ page, limit: PAGE, craft: this.craft() || undefined }));
  protected readonly pins = computed(() =>
    routeStops(this.list.items().flatMap((c) => (c.location ? [{ kind: 'COOPERATIVE', refId: c.id, name: c.name, city: c.city, ...c.location, day: null, verified: true }] : []))));

  constructor() {
    this.list.reload();
    effect(() => {
      this.translate.currentLang();
      untracked(() => this.translate.get(['COOPERATIVES.TITLE', 'COOPERATIVES.SUBTITLE']).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({ title: `${texts['COOPERATIVES.TITLE']} | MarocSphere`, description: texts['COOPERATIVES.SUBTITLE'], path: '/cooperatives' });
      }));
    });
  }

  protected choose(craft: Craft | ''): void {
    this.craft.set(craft);
    this.list.reload();
  }
}
