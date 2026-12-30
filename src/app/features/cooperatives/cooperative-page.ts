import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ProductCard, PublicArtisan } from '@core/models/catalog';
import { LicenceState } from '@core/models/cooperative';
import { injectNotFound } from '@core/seo/not-found';
import { SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { ProductCardView } from '@shared/components/cards/product-card';
import { NextDepartures } from '@shared/components/departures/next-departures';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { Photo } from '@shared/components/photo';
import { PlacesMap } from '@shared/components/places-map';
import { LocalTextPipe, localText } from '@shared/pipes/local-text.pipe';
import { craftLabelKey } from '@shared/utils/catalog-labels';
import { fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { pagedList } from '@shared/utils/paged-list';
import { directionsUrl, routeStops } from '@shared/utils/place-route';
import { valueOf } from '@shared/utils/resource';

const PAGE = 12;
const STATES: Record<LicenceState, { icon: string; classes: string }> = {
  VERIFIED: { icon: 'lucide:shield-check', classes: 'text-green-700' },
  DECLARED: { icon: 'lucide:info', classes: 'text-muted-foreground' },
  EXPIRED: { icon: 'lucide:alert-triangle', classes: 'text-amber-700' },
};

/**
 * One cooperative (server-rendered): its story, who works there, what they sell, the workshops with who leads each, and
 * its papers. A paper only declared never looks like one MarocSphere read.
 */
@Component({
  selector: 'app-cooperative-page',
  imports: [DatePipe, RouterLink, TranslatePipe, FormError, ListFoot, LocalTextPipe, NextDepartures, Photo, PlacesMap, ProductCardView],
  providers: [ItemActions],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './cooperative-page.html',
})
export class CooperativePage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);
  private readonly notFound = injectNotFound();
  protected readonly actions = inject(ItemActions);

  protected readonly read = rxResource({ params: () => this.id(), stream: ({ params }) => this.catalog.cooperative(params) });
  protected readonly shown = computed(() => valueOf(this.read) ?? null);
  protected readonly artisans = pagedList<PublicArtisan>((page) => this.catalog.artisans({ cooperativeId: this.id(), page, limit: PAGE }));
  protected readonly workshops = pagedList<ProductCard>((page) => this.catalog.cooperativeProducts(this.id(), { offering: 'WORKSHOP', page, limit: PAGE }));
  protected readonly products = pagedList<ProductCard>((page) => this.catalog.cooperativeProducts(this.id(), { offering: 'SALE', page, limit: PAGE }));
  protected readonly missing = computed(() => {
    const error = this.read.error();
    return !!error && ApiError.from(error).status === 404;
  });
  protected readonly failure = computed(() => {
    const error = this.read.error();
    return error ? this.texts.of(error, { NOT_FOUND: 'COOPERATIVES.NOT_FOUND' }) : '';
  });
  protected readonly pins = computed(() => {
    const c = this.shown();
    return c?.location ? routeStops([{ kind: 'COOPERATIVE', refId: c.id, name: c.name, city: c.city, ...c.location, day: null, verified: true }]) : [];
  });

  protected readonly states = STATES;
  protected readonly craftLabelKey = craftLabelKey;
  protected readonly directionsUrl = directionsUrl;
  protected readonly fullName = fullName;

  constructor() {
    effect(() => {
      this.id();
      untracked(() => [this.artisans, this.workshops, this.products].forEach((list) => list.reload()));
    });
    effect(() => {
      const c = this.shown();
      this.translate.currentLang();
      if (c) {
        const story = localText(c.story, this.translate.getCurrentLang());
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${c.name}, ${c.city} | MarocSphere`,
          description: story.slice(0, 160),
          path: `/cooperatives/${c.id}`,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: c.name,
            description: story,
            foundingDate: c.foundedYear ? String(c.foundedYear) : undefined,
            url: c.contact?.website ?? undefined,
            address: { '@type': 'PostalAddress', addressLocality: c.city, addressCountry: 'MA' },
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }
}
