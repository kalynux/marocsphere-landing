import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, Subscription, debounceTime, map } from 'rxjs';
import { Query } from '@core/api/api';
import { LANDMARK_CATEGORIES, Landmark, LandmarkCategory } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { PlacesMap } from '@shared/components/places-map';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { pagedList } from '@shared/utils/paged-list';
import { Position, RouteStop, distanceLabel, metresBetween, routeStops } from '@shared/utils/place-route';
import { Approx } from '@shared/components/approx';

interface Filters {
  q: string | null;
  category: LandmarkCategory | null;
  zone: string | null;
  unesco: boolean;
}

/** From the page's address; a value the API would refuse is left out. */
export function readLandmarkFilters(params: ParamMap): Filters {
  const category = params.get('category') as LandmarkCategory | null;
  return {
    q: params.get('q')?.trim().slice(0, 100) || null,
    category: category && LANDMARK_CATEGORIES.includes(category) ? category : null,
    zone: params.get('zone')?.trim().slice(0, 100) || null,
    unesco: params.get('unesco') === 'true',
  };
}

/** The places to visit, in a list (server-rendered) and on a map. The address holds the filters, never the visitor's position. */
@Component({
  selector: 'app-landmarks-page',
  imports: [RouterLink, TranslatePipe, FormError, ListFoot, MadPipe, PlacesMap, Approx],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landmarks-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LandmarksPage {
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly typed$ = new Subject<string>();
  private pinsRequest?: Subscription;

  protected readonly categories = LANDMARK_CATEGORIES;
  protected readonly radii = [2, 5, 10, 25, 50];
  protected readonly filters = signal<Filters>({ q: null, category: null, zone: null, unesco: false });
  protected readonly search = signal('');
  protected readonly zones = signal<{ zone: string; count: number }[]>([]);
  protected readonly filtered = computed(() => Object.values(this.filters()).some(Boolean) || !!this.position());
  /** Asked only when the visitor presses "near me"; it stays in the page. */
  protected readonly position = signal<Position | null>(null);
  protected readonly radius = signal(10);
  protected readonly locating = signal(false);
  protected readonly locationError = signal('');
  protected readonly list = pagedList<Landmark>((page) => this.catalog.landmarks({ ...this.query(), page, limit: 20 }));
  /** `null` until the browser has them: the server draws no map. */
  protected readonly pins = signal<RouteStop[] | null>(null);
  private browser = false;

  constructor() {
    this.route.queryParamMap.pipe(map(readLandmarkFilters), takeUntilDestroyed()).subscribe((filters) => {
      this.filters.set(filters);
      if (this.search().trim() !== (filters.q ?? '')) this.search.set(filters.q ?? '');
      this.reload();
    });
    this.typed$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe((q) => this.change({ q: q.trim() || null }));
    this.catalog.landmarkZones().subscribe({ next: (zones) => this.zones.set(zones), error: () => undefined });
    afterNextRender(() => {
      this.browser = true;
      this.loadPins();
    });
    effect(() => {
      this.translate.currentLang();
      const zone = this.filters().zone;
      this.translate.get(['LANDMARKS.SEO_TITLE', 'LANDMARKS.SUBTITLE']).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${texts['LANDMARKS.SEO_TITLE']}${zone ? ` : ${zone}` : ''} | MarocSphere`,
          description: texts['LANDMARKS.SUBTITLE'],
          path: zone ? `/landmarks?zone=${encodeURIComponent(zone)}` : '/landmarks',
        });
      });
    });
  }

  protected onType(value: string): void {
    this.search.set(value);
    this.typed$.next(value);
  }

  protected change(changes: Partial<Filters>): void {
    const next = { ...this.filters(), ...changes };
    void this.router.navigate([], { relativeTo: this.route, queryParams: { ...next, unesco: next.unesco || null }, scroll: 'manual' });
  }

  protected clear(): void {
    const near = !!this.position();
    this.position.set(null);
    this.search.set('');
    const { q, category, zone, unesco } = this.filters();
    if (q || category || zone || unesco) this.change({ q: null, category: null, zone: null, unesco: false });
    else if (near) this.reload();
  }

  protected nearMe(): void {
    this.locationError.set('');
    if (!navigator.geolocation) return this.locationError.set('LANDMARKS.NO_POSITION');
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.locating.set(false);
        this.position.set({ latitude: coords.latitude, longitude: coords.longitude });
        this.reload();
      },
      () => {
        this.locating.set(false);
        this.locationError.set('LANDMARKS.NO_POSITION');
      },
      { timeout: 15_000, maximumAge: 300_000 },
    );
  }

  protected setRadius(km: number): void {
    this.radius.set(km);
    this.reload();
  }

  protected distance(l: Landmark): string {
    const here = this.position();
    return here ? distanceLabel(metresBetween(here, l)) : '';
  }

  protected open(stop: RouteStop): void {
    void this.router.navigate(['/landmarks', stop.refId]);
  }

  private reload(): void {
    this.list.reload(false);
    if (this.browser) this.loadPins();
  }

  private loadPins(): void {
    this.pinsRequest?.unsubscribe();
    this.pinsRequest = this.catalog.landmarkPins(this.query()).subscribe({
      next: (pins) => this.pins.set(routeStops(pins.map((p) => ({ ...p, kind: 'LANDMARK', refId: p.id, city: p.zone, day: null, verified: true })))),
      // The list beside it says why.
      error: () => this.pins.set(null),
    });
  }

  private query(): Query {
    const { q, category, zone, unesco } = this.filters();
    const here = this.position();
    return {
      q: q ?? undefined,
      category: category ?? undefined,
      zone: zone ?? undefined,
      unesco: unesco || undefined,
      // Three decimals are a hundred metres: enough here, and no more of the visitor's position than needed.
      ...(here ? { near: `${here.latitude.toFixed(3)},${here.longitude.toFixed(3)}`, radiusKm: this.radius() } : {}),
    };
  }
}
