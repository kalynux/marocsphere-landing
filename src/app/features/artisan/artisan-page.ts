import { valueOf } from '@shared/utils/resource';
import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CatalogService } from '@core/services/catalog.service';
import { FavoritesService } from '@core/services/favorites.service';
import { ClientGate } from '@core/auth/client-gate';
import { ApiError } from '@core/api/api-error';
import { PageMeta } from '@core/api/api';
import { ProductCard, PublicReview } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { VisitPointCard } from '@shared/components/visit-point';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, fullName, imageOr } from '@shared/utils/display.utils';
import { badgeClasses, badgeIcon, badgeLabelKey, hasBadge, scoreBarColor } from '@shared/utils/badge.utils';
import { craftLabelKey, stars } from '@shared/utils/catalog-labels';
import { DatePipe } from '@shared/pipes/date-time.pipe';

type ArtisanTab = 'story' | 'products' | 'sustainability' | 'reviews';
const PRODUCTS_PAGE = 24;
const REVIEWS_PAGE = 10;

/**
 * An artisan's public page (server-rendered). Everything shown comes from the API: the legacy page
 * made up the city, the years of experience, the reviews and some eco figures.
 */
@Component({
  selector: 'app-artisan-page',
  imports: [DatePipe, RouterLink, TranslatePipe, MadPipe, DecimalPipe, VisitPointCard],
  templateUrl: './artisan-page.html',
  styleUrls: ['./artisan-page.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ArtisanPage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  readonly artisanRes = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.artisan(params),
  });
  readonly artisan = computed(() => valueOf(this.artisanRes) ?? null);
  readonly sustainability = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.artisanSustainability(params),
  });
  readonly eco = computed(() => {
    const s = valueOf(this.sustainability)?.summary;
    return s && s.productsAssessed > 0 ? s : null;
  });
  readonly missing = computed(() => {
    const error = this.artisanRes.error();
    return !!error && ApiError.from(error).status === 404;
  });
  readonly displayName = computed(() => {
    const a = this.artisan();
    return a ? fullName(a.firstName, a.lastName) : '';
  });

  readonly activeTab = signal<ArtisanTab>('story');
  readonly products = signal<ProductCard[]>([]);
  readonly productsMeta = signal<PageMeta | null>(null);
  readonly reviews = signal<PublicReview[]>([]);
  readonly reviewsMeta = signal<PageMeta | null>(null);
  readonly loadingList = signal(false);
  readonly actionError = signal('');

  readonly avatarUrl = avatarUrl;
  readonly imageOr = imageOr;
  readonly craftLabelKey = craftLabelKey;
  readonly stars = stars;
  readonly badgeClasses = badgeClasses;
  readonly badgeIcon = badgeIcon;
  readonly badgeLabelKey = badgeLabelKey;
  readonly hasBadge = hasBadge;
  readonly scoreBarColor = scoreBarColor;

  constructor() {
    // A new artisan (same component, new id): start the lists again.
    effect(() => {
      const id = this.id();
      this.products.set([]);
      this.reviews.set([]);
      this.productsMeta.set(null);
      this.reviewsMeta.set(null);
      this.loadProducts(id, 1);
      this.loadReviews(id, 1);
    });
    effect(() => {
      const a = this.artisan();
      if (a) {
        const name = fullName(a.firstName, a.lastName);
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${name} | MarocSphere`,
          description: (a.bio ?? `${name}${a.city ? ', ' + a.city : ''}`).slice(0, 160),
          path: `/artisans/${a.id}`,
          type: 'profile',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name,
            jobTitle: a.craftCategory ?? undefined,
            address: a.city ? { '@type': 'PostalAddress', addressLocality: a.city, addressCountry: 'MA' } : undefined,
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }

  setActiveTab(tab: ArtisanTab): void {
    this.activeTab.set(tab);
  }

  moreProducts(): void {
    const m = this.productsMeta();
    if (m && m.page < m.pages) this.loadProducts(this.id(), m.page + 1);
  }

  moreReviews(): void {
    const m = this.reviewsMeta();
    if (m && m.page < m.pages) this.loadReviews(this.id(), m.page + 1);
  }

  isFavorite(): boolean {
    return this.favorites.isFavorite('ARTISAN', this.id());
  }

  toggleFavorite(): void {
    if (!this.gate.allow()) return this.refuse();
    this.favorites.toggle('ARTISAN', this.id()).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  chat(): void {
    if (!this.gate.allow()) return this.refuse();
    this.gate.chatWith('ARTISAN', this.id()).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  private refuse(): void {
    if (this.gate.signedInOtherRole()) this.actionError.set('COMMON.CLIENTS_ONLY');
  }

  private loadProducts(id: string, page: number): void {
    this.loadingList.set(true);
    this.catalog.artisanProducts(id, { page, limit: PRODUCTS_PAGE }).subscribe({
      next: (r) => {
        if (id !== this.id()) return;
        this.products.update((list) => (page === 1 ? r.items : [...list, ...r.items]));
        this.productsMeta.set(r.meta);
        this.loadingList.set(false);
      },
      error: () => this.loadingList.set(false),
    });
  }

  private loadReviews(id: string, page: number): void {
    this.catalog.artisanReviews(id, { page, limit: REVIEWS_PAGE }).subscribe({
      next: (r) => {
        if (id !== this.id()) return;
        this.reviews.update((list) => (page === 1 ? r.items : [...list, ...r.items]));
        this.reviewsMeta.set(r.meta);
      },
      error: () => undefined,
    });
  }
}
