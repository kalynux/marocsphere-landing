import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Type } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { CooperativeSheet } from '@core/models/cooperative';
import { CatalogService } from '@core/services/catalog.service';
import { ItemActions } from '@shared/utils/item-actions';
import { CooperativePage } from './cooperative-page';
import { CooperativesPage } from './cooperatives-page';

const licence = { kind: 'LABEL', name: 'Label', number: null, issuer: null, expiresOn: null, verifiedOn: null } as const;
const coop = (over: Partial<CooperativeSheet> = {}): CooperativeSheet => ({
  id: 'c1', name: 'Al Amal', city: 'Safi', story: { fr: 'Histoire', en: 'Story', ar: 'قصة' }, crafts: ['POTTERY'], cover: null, location: null,
  artisanCount: 1, verified: false, foundedYear: null, memberCount: null, contact: null, licences: [], ...over,
});
const page = <T>(items: T[]) => of({ items, meta: { total: items.length, page: 1, limit: 12, pages: 1 } });

describe('the cooperatives', () => {
  const catalog = { cooperativePages: vi.fn(), cooperative: vi.fn(), cooperativeProducts: vi.fn(), artisans: vi.fn() };
  let fixture: ComponentFixture<unknown>;
  const element = () => fixture.nativeElement as HTMLElement;
  const open = async (component: Type<unknown>, id?: string) => {
    fixture = TestBed.createComponent(component);
    if (id) fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    catalog.cooperativePages.mockReturnValue(page([coop()]));
    catalog.cooperative.mockReturnValue(of(coop()));
    catalog.cooperativeProducts.mockReturnValue(page([]));
    catalog.artisans.mockReturnValue(page([{ id: 'a1', firstName: 'Fatima', lastName: 'Zahra', craftCategory: 'POTTERY' }]));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideTranslateService({ lang: 'en' }), { provide: CatalogService, useValue: catalog }],
    });
    TestBed.overrideComponent(CooperativePage, { set: { providers: [{ provide: ItemActions, useValue: { error: () => '' } }] } });
  });

  it('lists them, and asks again for one craft', async () => {
    await open(CooperativesPage);
    expect(element().querySelector('li a')!.getAttribute('href')).toBe('/cooperatives/c1');
    expect(element().textContent).toContain('Story');
    const select = element().querySelector('select')!;
    select.value = 'ZELLIGE';
    select.dispatchEvent(new Event('change'));
    expect(catalog.cooperativePages).toHaveBeenLastCalledWith(expect.objectContaining({ craft: 'ZELLIGE', page: 1 }));
  });

  it('never shows a declared or expired paper as verified', async () => {
    catalog.cooperative.mockReturnValue(of(coop({ licences: [{ ...licence, state: 'DECLARED' }, { ...licence, state: 'EXPIRED', expiresOn: '2020-01-01', verifiedOn: '2019-01-01T10:00:00Z' }] })));
    await open(CooperativePage, 'c1');
    expect(element().textContent).toContain('COOPERATIVES.DECLARED');
    expect(element().textContent).toContain('COOPERATIVES.EXPIRED');
    expect(element().textContent).not.toContain('COOPERATIVES.VERIFIED');
    expect(element().textContent).not.toContain('COOPERATIVES.HAS_VERIFIED');
  });

  it('shows its artisans, and asks for the workshops and the sales apart', async () => {
    await open(CooperativePage, 'c1');
    expect(catalog.artisans).toHaveBeenCalledWith(expect.objectContaining({ cooperativeId: 'c1' }));
    expect(element().querySelector('a[href="/artisans/a1"]')!.textContent).toContain('Fatima Zahra');
    expect(catalog.cooperativeProducts.mock.calls.map((c) => c[1].offering).sort()).toEqual(['SALE', 'WORKSHOP']);
  });

  it('says when it is not on the site', async () => {
    catalog.cooperative.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', 'no', 404)));
    await open(CooperativePage, 'c1');
    expect(element().textContent).toContain('COOPERATIVES.NOT_FOUND');
  });
});
