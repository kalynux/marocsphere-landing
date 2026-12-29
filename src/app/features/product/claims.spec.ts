import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { Badge, PublicArtisan, PublicProduct, Sustainability } from '@core/models/catalog';
import { CatalogService } from '@core/services/catalog.service';
import { ArtisanPage } from '../artisan/artisan-page';
import { ProductDetails } from './product-details';

const assessed = (productionType: string | null, badge: Badge): Sustainability => ({
  materials: null,
  production: {
    productionType, productionHours: null, energySource: null, usesRenewableEnergy: false,
    waterRecycling: false, waterUsageLiters: null, wasteRecycledPercent: null, recyclesWaste: false,
  },
  logistics: null,
  computed: {
    score: 40, badge, carbonFootprintKg: 1, waterUsageLiters: 1, materialCo2: 1, productionCo2: 1,
    transportCo2: 1, packagingCo2: 1, assessedAt: '2026-12-29T10:00:00Z',
  },
});

const product = (sustainability: Sustainability | null): PublicProduct => ({
  id: 'p1', name: 'Bowl', category: 'POTTERY_CERAMICS', coverUrl: null, coverSizes: null, sale: null, workshop: null,
  description: null, materials: [], manufacturingProcess: null, images: [], sustainability, publishedAt: '2026-12-29T10:00:00Z',
  artisan: { id: 'a1', firstName: 'Idir', lastName: 'Essai', city: null, cooperativeName: null, ratingAverage: 0, ratingCount: 0 },
});

const artisan = (exportEligible: boolean): PublicArtisan => ({
  id: 'a1', firstName: 'Idir', lastName: 'Essai', craftCategory: null, bio: null, city: null, cooperative: null,
  exportEligible, visitPoint: null, ratingAverage: 0, ratingCount: 0,
});

async function textOf(page: Type<unknown>, catalog: Partial<Record<keyof CatalogService, unknown>>): Promise<string> {
  const list = () => of({ items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 0 } });
  const answers = new Proxy(catalog, { get: (own, name) => own[name as keyof CatalogService] ?? list });
  TestBed.configureTestingModule({
    imports: [page],
    providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideTranslateService(),
      { provide: CatalogService, useValue: answers },
    ],
  });
  const fixture = TestBed.createComponent(page);
  fixture.componentRef.setInput('id', 'x1');
  fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

/** What a page promises to a buyer comes from the data, or is not said. */
describe('claims', () => {
  const productPage = (s: Sustainability | null) => textOf(ProductDetails, { product: () => of(product(s)), artisanSustainability: () => of(null) });
  const artisanPage = (abroad: boolean) => textOf(ArtisanPage, { artisan: () => of(artisan(abroad)), artisanSustainability: () => of(null) });

  it('promises nothing about a product nobody assessed', async () => {
    const text = await productPage(null);
    expect(text).toContain('Bowl');
    expect(text).not.toMatch(/HANDMADE|SUSTAINABILITY_BADGE|FAIR|MASTER/);
  });

  it('says handmade and shows the badge when the product has them', async () => {
    const text = await productPage(assessed('HANDMADE', 'GOLD'));
    expect(text).toContain('PRODUCT_DETAILS.HANDMADE');
    expect(text).toContain('PRODUCT_DETAILS.SUSTAINABILITY_BADGE');
  });

  it('does not say handmade of a piece made with machines, nor of one the artisan did not describe', async () => {
    expect(await productPage(assessed('MACHINE_ASSISTED', 'NONE'))).not.toMatch(/HANDMADE|SUSTAINABILITY_BADGE/);
    TestBed.resetTestingModule();
    expect(await productPage(assessed(null, 'NONE'))).not.toContain('HANDMADE');
  });

  it('promises shipping abroad only for an artisan who exports', async () => {
    expect(await artisanPage(true)).toContain('ARTISAN_PROFILE.ASSURANCE_SHIPPING_TEXT');
    TestBed.resetTestingModule();
    const text = await artisanPage(false);
    expect(text).toContain('Idir');
    expect(text).not.toMatch(/ASSURANCE|HANDMADE|VERIFIED|FAIR/);
  });
});
