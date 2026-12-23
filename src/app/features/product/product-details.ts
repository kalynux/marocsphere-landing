import { valueOf } from '@shared/utils/resource';
import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { of } from 'rxjs';
import { CatalogService } from '@core/services/catalog.service';
import { CartService, MAX_QUANTITY, cartErrorKey } from '@core/services/cart.service';
import { FavoritesService } from '@core/services/favorites.service';
import { ClientGate } from '@core/auth/client-gate';
import { ApiError } from '@core/api/api-error';
import { Badge, Sustainability } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { injectNotFound } from '@core/seo/not-found';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { imageOr, initials } from '@shared/utils/display.utils';
import { badgeClasses, badgeIcon, badgeLabelKey, hasBadge, scoreBarColor } from '@shared/utils/badge.utils';

/** The flat sustainability view the template shows (the API nests it in four parts). */
export interface EcoView {
  badge: Badge;
  score: number;
  carbonFootprintKg: number;
  materialCo2: number;
  productionCo2: number;
  transportCo2: number;
  packagingCo2: number;
  waterUsageLiters: number;
  recycledMaterialPercent: number | null;
  localSourcingPercent: number | null;
  wasteRecycledPercent: number | null;
  transportDistanceKm: number | null;
  productionType: string | null;
  rawMaterialSource: string | null;
  packagingType: string | null;
  energySource: string | null;
  usesNaturalDyes: boolean;
  usesRecycledMaterials: boolean;
  usesOrganicMaterials: boolean;
  waterRecycling: boolean;
  usesRenewableEnergy: boolean;
  recyclesWaste: boolean;
}

export function ecoView(s: Sustainability | null): EcoView | null {
  if (!s?.computed) return null;
  const m = s.materials;
  const p = s.production;
  const l = s.logistics;
  const c = s.computed;
  return {
    badge: c.badge,
    score: c.score,
    carbonFootprintKg: c.carbonFootprintKg,
    materialCo2: c.materialCo2,
    productionCo2: c.productionCo2,
    transportCo2: c.transportCo2,
    packagingCo2: c.packagingCo2,
    waterUsageLiters: c.waterUsageLiters,
    recycledMaterialPercent: m?.recycledMaterialPercent ?? null,
    localSourcingPercent: m?.localSourcingPercent ?? null,
    wasteRecycledPercent: p?.wasteRecycledPercent ?? null,
    transportDistanceKm: l?.transportDistanceKm ?? null,
    productionType: p?.productionType ?? null,
    rawMaterialSource: m?.rawMaterialSource ?? null,
    packagingType: l?.packagingType ?? null,
    energySource: p?.energySource ?? null,
    usesNaturalDyes: !!m?.usesNaturalDyes,
    usesRecycledMaterials: !!m?.usesRecycledMaterials,
    usesOrganicMaterials: !!m?.usesOrganicMaterials,
    waterRecycling: !!p?.waterRecycling,
    usesRenewableEnergy: !!p?.usesRenewableEnergy,
    recyclesWaste: !!p?.recyclesWaste,
  };
}

const SOURCE_KEYS: Record<string, string> = {
  LOCAL: 'SOURCE_LOCAL_REGION', REGIONAL: 'SOURCE_REGIONAL', NATIONAL: 'SOURCE_NATIONAL', INTERNATIONAL: 'SOURCE_INTERNATIONAL',
};
const PACKAGING_KEYS: Record<string, string> = {
  ECO_FRIENDLY: 'PACKAGING_ECO_FRIENDLY', RECYCLED: 'PACKAGING_RECYCLED', STANDARD: 'PACKAGING_STANDARD', PLASTIC_HEAVY: 'PACKAGING_PLASTIC_HEAVY',
};
const ENERGY_KEYS: Record<string, string> = {
  SOLAR: 'ENERGY_SOLAR', WIND: 'ENERGY_WIND', HYDRO: 'ENERGY_HYDRO', MIXED: 'ENERGY_MIXED', FOSSIL: 'ENERGY_FOSSIL', GRID: 'ENERGY_MIXED',
};
const PRODUCTION_KEYS: Record<string, string> = {
  HANDMADE: 'PROD_HANDMADE', MIXED: 'PROD_MIXED', MACHINE_ASSISTED: 'PROD_MACHINE_ASSISTED',
};

/** One product (server-rendered): photos, buying (cart), the workshop, its sustainability. */
@Component({
  selector: 'app-product-details',
  imports: [RouterLink, TranslatePipe, MadPipe, DecimalPipe],
  templateUrl: './product-details.html',
  styleUrls: ['./product-details.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ProductDetails {
  readonly id = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly notFound = injectNotFound();

  readonly productRes = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.catalog.product(params),
  });
  readonly product = computed(() => valueOf(this.productRes) ?? null);
  readonly artisanProfile = rxResource({
    params: () => this.product()?.artisan.id,
    stream: ({ params }) => (params ? this.catalog.artisanSustainability(params) : of(null)),
  });
  readonly eco = computed(() => ecoView(this.product()?.sustainability ?? null));
  readonly missing = computed(() => {
    const error = this.productRes.error();
    return !!error && ApiError.from(error).status === 404;
  });
  readonly images = computed(() => {
    const p = this.product();
    if (!p) return [];
    return p.images.length ? p.images.map((i) => i.url) : [imageOr(p.coverUrl)];
  });
  readonly maxQuantity = computed(() => Math.min(this.product()?.sale?.stock ?? 0, MAX_QUANTITY));
  readonly inCart = computed(() => this.cart.quantityOf(this.id()));

  readonly selectedImageIndex = signal(0);
  readonly showLightbox = signal(false);
  readonly quantity = signal(1);
  readonly adding = signal(false);
  readonly notice = signal('');
  readonly actionError = signal('');

  readonly initials = initials;
  readonly badgeClasses = badgeClasses;
  readonly badgeIcon = badgeIcon;
  readonly badgeLabelKey = badgeLabelKey;
  readonly hasBadge = hasBadge;
  readonly scoreBarColor = scoreBarColor;

  constructor() {
    effect(() => {
      const p = this.product();
      if (p) {
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${p.name} | MarocSphere`,
          description: (p.description ?? p.name).slice(0, 160),
          path: `/products/${p.id}`,
          image: p.coverUrl ?? undefined,
          type: 'product',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.name,
            description: p.description ?? undefined,
            image: p.images.map((i) => i.url),
            brand: { '@type': 'Brand', name: `${p.artisan.firstName} ${p.artisan.lastName}` },
            ...(p.ratingCount > 0
              ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.ratingAverage, reviewCount: p.ratingCount } }
              : {}),
            ...(p.sale
              ? {
                  offers: {
                    '@type': 'Offer',
                    price: (p.sale.price / 100).toFixed(2),
                    priceCurrency: p.sale.currency,
                    availability: p.sale.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                  },
                }
              : {}),
          },
        });
      }
      if (this.missing()) this.notFound();
    });
  }

  incrementQuantity(): void {
    if (this.quantity() < this.maxQuantity()) this.quantity.update((q) => q + 1);
  }

  decrementQuantity(): void {
    if (this.quantity() > 1) this.quantity.update((q) => q - 1);
  }

  addToCart(thenCheckout = false): void {
    const p = this.product();
    if (!p?.sale?.inStock || this.adding()) return;
    this.adding.set(true);
    this.actionError.set('');
    this.cart.add(p.id, this.quantity()).subscribe({
      next: () => {
        this.adding.set(false);
        if (thenCheckout) {
          void this.router.navigate(['/cart']);
          return;
        }
        this.notice.set('PRODUCT_DETAILS.ADDED_TO_CART');
        setTimeout(() => this.notice.set(''), 3000);
      },
      error: (err: unknown) => {
        this.adding.set(false);
        this.actionError.set(cartErrorKey(err));
      },
    });
  }

  bookWorkshop(): void {
    void this.router.navigate(['/book/workshop', this.id()]);
  }

  isFavorite(): boolean {
    return this.favorites.isFavorite('PRODUCT', this.id());
  }

  toggleFavorite(): void {
    if (!this.gate.allow()) {
      if (this.gate.signedInOtherRole()) this.actionError.set('COMMON.CLIENTS_ONLY');
      return;
    }
    this.favorites.toggle('PRODUCT', this.id()).subscribe({ error: () => this.actionError.set('COMMON.ERROR_GENERIC') });
  }

  selectImage(index: number): void {
    this.selectedImageIndex.set(index);
  }

  openLightbox(index: number): void {
    this.selectedImageIndex.set(index);
    this.showLightbox.set(true);
  }

  closeLightbox(): void {
    this.showLightbox.set(false);
  }

  sourceKey(source: string | null): string {
    return 'PRODUCT_DETAILS.' + (SOURCE_KEYS[source ?? ''] ?? 'SOURCE_UNKNOWN');
  }

  packagingKey(type: string | null): string {
    return 'PRODUCT_DETAILS.' + (PACKAGING_KEYS[type ?? ''] ?? 'PACKAGING_STANDARD');
  }

  energyKey(source: string | null): string {
    return 'PRODUCT_DETAILS.' + (ENERGY_KEYS[source ?? ''] ?? 'ENERGY_MIXED');
  }

  productionKey(type: string | null): string {
    return 'PRODUCT_DETAILS.' + (PRODUCTION_KEYS[type ?? ''] ?? 'PROD_HANDMADE');
  }
}
