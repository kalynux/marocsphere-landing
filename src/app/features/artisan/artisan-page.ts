import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { CatalogService } from '@core/services/catalog.service';
import { ApiError } from '@core/api/api-error';
import { ErrorTexts } from '@core/api/error-texts';
import { ProductCard } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { ProductCardView } from '@shared/components/cards/product-card';
import { Moments } from '@shared/components/community/moments';
import { FormError } from '@shared/components/form-error/form-error';
import { HeartButton } from '@shared/components/heart-button';
import { ListFoot } from '@shared/components/list-foot';
import { Rating } from '@shared/components/rating';
import { ReportButton } from '@shared/components/report-button';
import { ReviewList } from '@shared/components/review-list';
import { VisitPointCard } from '@shared/components/visit-point';
import { avatarUrl, fullName } from '@shared/utils/display.utils';
import { badgeClasses, badgeIcon, badgeLabelKey, hasBadge, scoreBarColor } from '@shared/utils/badge.utils';
import { craftLabelKey } from '@shared/utils/catalog-labels';
import { ItemActions } from '@shared/utils/item-actions';
import { pagedList } from '@shared/utils/paged-list';
import { valueOf } from '@shared/utils/resource';

type ArtisanTab = 'story' | 'products' | 'sustainability' | 'reviews';
const PRODUCTS_PAGE = 24;

/**
 * An artisan's public page (server-rendered). Everything shown comes from the API: the legacy page
 * made up the city, the years of experience, the reviews and some eco figures.
 */
@Component({
  selector: 'app-artisan-page',
  imports: [RouterLink, TranslatePipe, FormError, HeartButton, ListFoot, Moments, ProductCardView, Rating, ReportButton, ReviewList, VisitPointCard],
  providers: [ItemActions],
  templateUrl: './artisan-page.html',
  styleUrls: ['./artisan-page.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ArtisanPage {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly texts = inject(ErrorTexts);
  private readonly translate = inject(TranslateService);
  private readonly notFound = injectNotFound();
  protected readonly actions = inject(ItemActions);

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
    const s = valueOf(this.sustainability);
    return s && s.productsAssessed > 0 ? s : null;
  });
  readonly missing = computed(() => {
    const error = this.artisanRes.error();
    return !!error && ApiError.from(error).status === 404;
  });
  protected readonly failure = computed(() => {
    const error = this.artisanRes.error();
    return !error ? '' : this.missing() ? 'ARTISAN_PROFILE.ERROR_NOT_FOUND' : this.texts.of(error);
  });
  readonly displayName = computed(() => {
    const a = this.artisan();
    return a ? fullName(a.firstName, a.lastName) : '';
  });

  readonly activeTab = signal<ArtisanTab>('story');
  readonly products = pagedList<ProductCard>((page) => this.catalog.artisanProducts(this.id(), { page, limit: PRODUCTS_PAGE }));
  readonly productCount = computed(() => this.products.meta()?.total ?? 0);

  readonly avatarUrl = avatarUrl;
  readonly craftLabelKey = craftLabelKey;
  readonly badgeClasses = badgeClasses;
  readonly badgeIcon = badgeIcon;
  readonly badgeLabelKey = badgeLabelKey;
  readonly hasBadge = hasBadge;
  readonly scoreBarColor = scoreBarColor;

  constructor() {
    // A new artisan (same component, new id): start the list again.
    effect(() => {
      this.id();
      untracked(() => this.products.reload());
    });
    effect(() => {
      const a = this.artisan();
      if (a) {
        const name = fullName(a.firstName, a.lastName);
        // The craft in words: a search engine would show the code.
        this.translate.get(craftLabelKey(a.craftCategory)).subscribe((craft: string) => {
          this.seo.clearJsonLd();
          this.seo.apply({
            title: `${name}${a.craftCategory ? ', ' + craft : ''} | MarocSphere`,
            description: (a.bio ?? [name, craft, a.city].filter(Boolean).join(', ')).slice(0, 160),
            path: `/artisans/${a.id}`,
            type: 'profile',
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'Person',
              name,
              jobTitle: a.craftCategory ? craft : undefined,
              address: a.city ? { '@type': 'PostalAddress', addressLocality: a.city, addressCountry: 'MA' } : undefined,
            },
          });
        });
      }
      if (this.missing()) this.notFound();
    });
  }

  setActiveTab(tab: ArtisanTab): void {
    this.activeTab.set(tab);
  }
}
