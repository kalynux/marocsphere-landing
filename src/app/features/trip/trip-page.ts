import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { SharedTrip } from '@core/models/itinerary';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { PlacesMap } from '@shared/components/places-map';
import { directionsUrl, routeStops } from '@shared/utils/place-route';
import { valueOf } from '@shared/utils/resource';

const PAGES: Record<string, string> = { LANDMARK: '/landmarks', ARTISAN: '/artisans', GUIDE: '/guides', EXPERIENCE: '/experiences' };

/** A trip its client shares by a link (server-rendered for the previews of WhatsApp and Facebook). */
@Component({
  selector: 'app-trip-page',
  imports: [RouterLink, TranslatePipe, PlacesMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl px-4 py-8 text-start">
      @if (tripRes.isLoading()) {
        <p class="py-16 text-center text-muted-foreground" role="status">{{ 'COMMON.LOADING' | translate }}</p>
      }
      @if (tripRes.error()) {
        <div class="py-16 text-center">
          <p class="font-semibold">{{ failure() | translate }}</p>
          @if (!missing()) { <button type="button" (click)="tripRes.reload()" class="mt-3 underline font-semibold">{{ 'COMMON.RETRY' | translate }}</button> }
        </div>
      }
      @if (trip(); as t) {
        <p class="text-sm text-muted-foreground">{{ 'SHARE.INTRO' | translate }}</p>
        <h1 class="mt-1 text-3xl font-extrabold break-words">{{ t.title }}</h1>
        <div class="mt-6 grid gap-6 md:grid-cols-2">
          <ol class="flex flex-col gap-5">
            @for (day of days(); track day.number) {
              <li class="rounded-2xl border border-border bg-card p-5">
                <h2 class="font-bold">{{ 'SHARE.DAY' | translate: { n: day.number } }}@if (day.city) { · {{ day.city }}}</h2>
                <ul class="mt-3 flex flex-col gap-2 text-sm">
                  @for (stop of day.stops; track $index) {
                    <li class="flex items-center gap-3">
                      <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white" [style.background]="stop.pin?.color ?? '#8a7f76'">{{ stop.pin?.order ?? '•' }}</span>
                      @if (stop.page; as page) {
                        <a [routerLink]="page" class="min-w-0 flex-1 break-words font-semibold underline">{{ stop.title }}</a>
                      } @else {
                        <span class="min-w-0 flex-1 break-words font-semibold">{{ stop.title }}</span>
                      }
                      @if (stop.pin; as pin) { <a [href]="directionsUrl(pin)" target="_blank" rel="noopener" class="whitespace-nowrap text-primary font-semibold">{{ 'CLIENT.GO_THERE' | translate }}</a> }
                    </li>
                  }
                </ul>
              </li>
            }
          </ol>
          @if (pins().length) { <app-places-map [stops]="pins()" streets class="h-80 md:h-[32rem] md:sticky md:top-24 rounded-2xl border border-border overflow-hidden" /> }
        </div>
      }
      @if (trip() || missing()) {
        <p class="mt-8 text-center"><a routerLink="/account" class="inline-block px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">{{ 'SHARE.PLAN_MINE' | translate }}</a></p>
      }
    </div>
  `,
})
export class TripPage {
  readonly token = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly notFound = injectNotFound();
  private readonly texts = inject(ErrorTexts);


  protected readonly directionsUrl = directionsUrl;
  protected readonly tripRes = rxResource({ params: () => this.token(), stream: ({ params }) => this.catalog.sharedTrip(params) });
  protected readonly trip = computed<SharedTrip | null>(() => valueOf(this.tripRes) ?? null);
  protected readonly missing = computed(() => {
    const error = this.tripRes.error();
    return !!error && ApiError.from(error).status === 404;
  });
  protected readonly failure = computed(() => this.texts.of(this.tripRes.error(), { NOT_FOUND: 'SHARE.NOT_FOUND' }));
  /** The stops whose point is known, numbered as on the map. */
  protected readonly pins = computed(() =>
    routeStops(
      (this.trip()?.days ?? []).flatMap((d) =>
        d.stops.flatMap((s) =>
          s.latitude === null || s.longitude === null
            ? []
            : [{ kind: s.kind, refId: s.refId, name: s.title, city: d.city, latitude: s.latitude, longitude: s.longitude, day: d.number, verified: true }],
        ),
      ),
    ),
  );
  protected readonly days = computed(() => {
    let next = 0;
    return (this.trip()?.days ?? []).map((d) => ({
      ...d,
      stops: d.stops.map((s) => ({
        title: s.title,
        page: PAGES[s.kind] ? [PAGES[s.kind], s.refId] : null,
        pin: s.latitude === null || s.longitude === null ? null : this.pins()[next++],
      })),
    }));
  });

  constructor() {
    effect(() => {
      const t = this.trip();
      if (t) {
        const cities = [...new Set(t.days.map((d) => d.city).filter(Boolean))].join(', ');
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${t.title} | MarocSphere`,
          description: [this.translate.instant('SHARE.INTRO'), cities].filter(Boolean).join(' : '),
          path: `/trips/${encodeURIComponent(this.token())}`,
          noindex: true,
        });
      }
      if (this.missing()) this.notFound();
    });
  }
}
