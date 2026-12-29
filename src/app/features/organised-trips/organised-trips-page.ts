import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SeoService } from '@core/seo/seo.service';

const HAPPYCORE = 'https://happycore-marrakech.com';

/** The trips Happycore publishes on its site: a price or a group size changed there is changed here. */
const TRIPS = [
  {
    slug: 'sisterhood', name: 'Happycore Sisterhood', euros: 1323, image: '/images/blog/voyage-solo-maroc.jpg',
    who: 'ORGANISED_TRIPS.SISTERHOOD_WHO', format: 'ORGANISED_TRIPS.SISTERHOOD_FORMAT',
    included: ['ORGANISED_TRIPS.SISTERHOOD_1', 'ORGANISED_TRIPS.SISTERHOOD_2', 'ORGANISED_TRIPS.SISTERHOOD_3'],
  },
  {
    slug: 'roots', name: 'Happycore Roots', euros: 1603, image: '/images/blog/securite-maroc.jpg',
    who: 'ORGANISED_TRIPS.ROOTS_WHO', format: 'ORGANISED_TRIPS.ROOTS_FORMAT',
    included: ['ORGANISED_TRIPS.ROOTS_1', 'ORGANISED_TRIPS.ROOTS_2', 'ORGANISED_TRIPS.ROOTS_3'],
  },
  {
    slug: 'executive', name: 'Happycore Executive', euros: 2450, image: '/images/blog/hotels-riads-maroc.jpg',
    who: 'ORGANISED_TRIPS.EXECUTIVE_WHO', format: 'ORGANISED_TRIPS.EXECUTIVE_FORMAT',
    included: ['ORGANISED_TRIPS.EXECUTIVE_1', 'ORGANISED_TRIPS.EXECUTIVE_2', 'ORGANISED_TRIPS.EXECUTIVE_3'],
  },
];

/** The organised trips of Happycore, a partner under the same management: said on the page, booked on its site. */
@Component({
  selector: 'app-organised-trips-page',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-6xl px-4 py-10 text-start">
      <h1 class="text-3xl lg:text-4xl font-heading font-bold">{{ 'ORGANISED_TRIPS.TITLE' | translate }}</h1>
      <p class="mt-3 max-w-2xl text-muted-foreground">{{ 'ORGANISED_TRIPS.INTRO' | translate }}</p>
      <p class="mt-5 max-w-2xl rounded-2xl border border-border bg-card px-5 py-4 text-sm">{{ 'ORGANISED_TRIPS.PARTNER' | translate }}</p>

      <ul class="mt-8 grid gap-6 md:grid-cols-3">
        @for (trip of trips; track trip.slug) {
          <li class="flex flex-col overflow-hidden rounded-3xl border border-border bg-card">
            <img [src]="trip.image" alt="" class="h-48 w-full object-cover" />
            <div class="flex flex-1 flex-col gap-4 p-6">
              <div>
                <h2 class="text-xl font-bold">{{ trip.name }}</h2>
                <p class="mt-1 text-sm text-muted-foreground">{{ trip.who | translate }}</p>
              </div>
              <p class="text-sm font-semibold">{{ trip.format | translate }}</p>
              <ul class="flex list-disc flex-col gap-1.5 ps-5 text-sm">
                @for (line of trip.included; track line) { <li>{{ line | translate }}</li> }
              </ul>
              <p class="mt-auto pt-2 font-bold">{{ 'ORGANISED_TRIPS.FROM' | translate: { price: trip.price } }}</p>
              <a [href]="trip.url" target="_blank" rel="noopener sponsored" class="rounded-xl bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground">
                {{ 'ORGANISED_TRIPS.SEE' | translate }}<span class="sr-only"> : {{ trip.name }}</span>
              </a>
            </div>
          </li>
        }
      </ul>
      <p class="mt-6 text-sm text-muted-foreground">{{ 'ORGANISED_TRIPS.PRICES_NOTE' | translate }}</p>
    </div>
  `,
})
export class OrganisedTripsPage {
  protected readonly trips = TRIPS.map((t) => ({
    ...t,
    price: `${new Intl.NumberFormat('fr-FR').format(t.euros)} €`,
    url: `${HAPPYCORE}/${t.slug}?utm_source=marocsphere&utm_medium=partner&utm_campaign=organised-trips`,
  }));

  constructor() {
    inject(SeoService).apply({
      title: 'Voyages organisés au Maroc | MarocSphere',
      description: 'Trois voyages organisés à Marrakech et Essaouira, proposés par Happycore, partenaire de MarocSphere.',
      path: '/organised-trips',
    });
  }
}
