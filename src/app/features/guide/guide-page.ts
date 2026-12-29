import { valueOf } from '@shared/utils/resource';
import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CatalogService } from '@core/services/catalog.service';
import { FavoritesService } from '@core/services/favorites.service';
import { ClientGate } from '@core/auth/client-gate';
import { ApiError } from '@core/api/api-error';
import { PageMeta } from '@core/api/api';
import { ExperienceCard, PublicReview } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { VisitPointCard } from '@shared/components/visit-point';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, formatDuration, fullName, imageOr } from '@shared/utils/display.utils';
import { stars } from '@shared/utils/catalog-labels';
import { DatePipe } from '@shared/pipes/date-time.pipe';

const REVIEWS_PAGE = 10;

/** A guide's public page (server-rendered): profile, experiences, private tour, reviews. */
@Component({
  selector: 'app-guide-page',
  imports: [DatePipe, RouterLink, TranslatePipe, MadPipe, DecimalPipe, VisitPointCard],
  templateUrl: './guide-page.html',
  styleUrls: ['./guide-page.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class GuidePage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  readonly guideRes = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.guide(params),
  });
  readonly guide = computed(() => valueOf(this.guideRes) ?? null);
  readonly experiencesRes = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.guideExperiences(params, { limit: 50 }),
  });
  readonly experiences = computed<ExperienceCard[]>(() => valueOf(this.experiencesRes)?.items ?? []);
  readonly missing = computed(() => {
    const error = this.guideRes.error();
    return !!error && ApiError.from(error).status === 404;
  });
  readonly displayName = computed(() => {
    const g = this.guide();
    return g ? fullName(g.firstName, g.lastName) : '';
  });

  readonly reviews = signal<PublicReview[]>([]);
  readonly reviewsMeta = signal<PageMeta | null>(null);
  readonly actionError = signal('');

  readonly avatarUrl = avatarUrl;
  readonly imageOr = imageOr;
  readonly formatDuration = formatDuration;
  readonly stars = stars;

  constructor() {
    effect(() => {
      const id = this.id();
      this.reviews.set([]);
      this.reviewsMeta.set(null);
      this.loadReviews(id, 1);
    });
    effect(() => {
      const g = this.guide();
      if (g) {
        const name = fullName(g.firstName, g.lastName);
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${name} | MarocSphere`,
          description: (g.bio ?? `${name}${g.city ? ', ' + g.city : ''}`).slice(0, 160),
          path: `/guides/${g.id}`,
          type: 'profile',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name,
            jobTitle: 'Tour guide',
            knowsLanguage: g.languages,
            address: g.city ? { '@type': 'PostalAddress', addressLocality: g.city, addressCountry: 'MA' } : undefined,
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }

  bookPrivateTour(): void {
    void this.router.navigate(['/book/guide', this.id()]);
  }

  isFavorite(): boolean {
    return this.favorites.isFavorite('GUIDE', this.id());
  }

  toggleFavorite(): void {
    if (!this.gate.allow()) return this.refuse();
    this.favorites.toggle('GUIDE', this.id()).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  chat(): void {
    if (!this.gate.allow()) return this.refuse();
    this.gate.chatWith('GUIDE', this.id()).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  moreReviews(): void {
    const m = this.reviewsMeta();
    if (m && m.page < m.pages) this.loadReviews(this.id(), m.page + 1);
  }

  private refuse(): void {
    if (this.gate.signedInOtherRole()) this.actionError.set('COMMON.CLIENTS_ONLY');
  }

  private loadReviews(id: string, page: number): void {
    this.catalog.guideReviews(id, { page, limit: REVIEWS_PAGE }).subscribe({
      next: (r) => {
        if (id !== this.id()) return;
        this.reviews.update((list) => (page === 1 ? r.items : [...list, ...r.items]));
        this.reviewsMeta.set(r.meta);
      },
      error: () => undefined,
    });
  }
}
