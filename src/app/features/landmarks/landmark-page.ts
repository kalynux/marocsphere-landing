import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { Moments } from '@shared/components/community/moments';
import { FormError } from '@shared/components/form-error/form-error';
import { PlacesMap } from '@shared/components/places-map';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { directionsUrl, routeStops } from '@shared/utils/place-route';
import { valueOf } from '@shared/utils/resource';
import { Approx } from '@shared/components/approx';

/** One place to visit (server-rendered), what is around it, and "add to my trip". */
@Component({
  selector: 'app-landmark-page',
  imports: [RouterLink, TranslatePipe, FormError, MadPipe, Moments, PlacesMap, Approx],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landmark-page.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LandmarkPage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly notFound = injectNotFound();

  protected readonly directionsUrl = directionsUrl;
  protected readonly place = rxResource({ params: () => this.id(), stream: ({ params }) => this.catalog.landmark(params) });
  protected readonly shown = computed(() => valueOf(this.place) ?? null);
  private readonly around = rxResource({
    params: () => this.shown() ?? undefined,
    stream: ({ params: l }) => (l ? this.catalog.landmarks({ near: `${l.latitude},${l.longitude}`, radiusKm: 5, limit: 7 }) : of(null)),
  });
  protected readonly nearby = computed(() => (valueOf(this.around)?.items ?? []).filter((l) => l.id !== this.id()).slice(0, 6));
  protected readonly missing = computed(() => {
    const error = this.place.error();
    return !!error && ApiError.from(error).status === 404;
  });
  protected readonly failure = computed(() => {
    const error = this.place.error();
    return error ? this.texts.of(error, { NOT_FOUND: 'LANDMARKS.NOT_FOUND' }) : '';
  });
  protected readonly pins = computed(() => {
    const l = this.shown();
    return l ? routeStops([{ kind: 'LANDMARK', refId: l.id, name: l.name, city: l.zone, latitude: l.latitude, longitude: l.longitude, day: null, verified: true }]) : [];
  });

  constructor() {
    effect(() => {
      const l = this.shown();
      if (l) {
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${l.name}, ${l.zone} | MarocSphere`,
          description: (l.description ?? `${l.name}, ${l.zone}`).slice(0, 160),
          path: `/landmarks/${l.id}`,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'TouristAttraction',
            name: l.name,
            description: l.description ?? undefined,
            geo: { '@type': 'GeoCoordinates', latitude: l.latitude, longitude: l.longitude },
            address: { '@type': 'PostalAddress', addressLocality: l.zone, addressCountry: 'MA' },
            isAccessibleForFree: l.entryFee === 0,
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }
}
