import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { ApiError } from '@core/api/api-error';
import { Passport } from '@core/models/passport';
import { DeparturesService } from '@core/services/departures.service';
import { PassportsService } from '@core/services/passports.service';
import { PassportPage } from './passport-page';

const passport = (over: Partial<Passport> = {}): Passport => ({
  number: 7, name: 'Bol bleu', uniquePiece: true, coverUrl: null, coverSizes: null, words: null,
  facts: [
    { kind: 'MAKER', value: 'Fatima', declaredOn: '2026-12-01', verifiedOn: '2026-12-02' },
    { kind: 'MATERIAL', value: 'Argile', declaredOn: '2026-12-01', verifiedOn: null },
  ],
  artisan: { id: 'a1', name: null, onSite: true }, cooperative: { id: 'c1', name: 'Potiers', onSite: true }, product: { id: 'p1', name: 'Bol', onSite: true },
  updatedAt: '2026-12-30T08:00:00Z', ...over,
});

describe('the passport of an object', () => {
  const one = vi.fn();
  const list = vi.fn();
  let fixture: ComponentFixture<PassportPage>;
  const page = () => fixture.nativeElement as HTMLElement;
  const open = async () => {
    fixture = TestBed.createComponent(PassportPage);
    fixture.componentRef.setInput('number', '7');
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
  };

  beforeEach(() => {
    vi.resetAllMocks();
    one.mockReturnValue(of(passport()));
    list.mockReturnValue(of({ items: [], meta: { total: 0, page: 1, limit: 12, pages: 0 } }));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideTranslateService({ lang: 'en' }), { provide: PassportsService, useValue: { one } }, { provide: DeparturesService, useValue: { list } }],
    });
  });

  it('never shows a declared fact as a verified one', async () => {
    await open();
    const facts = [...page().querySelectorAll('dl > div')].map((f) => f.textContent);
    expect(facts[0]).toContain('PASSPORT.VERIFIED_ON');
    expect(facts[1]).toContain('PASSPORT.DECLARED_ON');
    expect(facts[1]).not.toContain('PASSPORT.VERIFIED_ON');
  });

  it('leads to the next departure with this artisan', async () => {
    const departure = { joinable: true, status: 'OPEN', minPeople: 4, peopleCount: 2, startDate: '2999-03-14' };
    list.mockReturnValue(of({ items: [{ ...departure, id: 'd1', artisan: null }, { ...departure, id: 'd2', artisan: { id: 'a1', name: 'F' } }], meta: {} }));
    await open();
    expect(list).toHaveBeenCalledWith({ cooperativeId: 'c1', limit: 12 });
    expect(page().querySelector('a[href="/departures/d2"]')?.textContent).toContain('PASSPORT.SEE_DEPARTURE');
  });

  it('leads to the workshop when there is no departure', async () => {
    await open();
    expect(page().querySelector('a[href="/cooperatives/c1"]')?.textContent).toContain('PASSPORT.SEE_WORKSHOP');
  });

  it('says when it is not on the site', async () => {
    one.mockReturnValue(throwError(() => new ApiError('NOT_FOUND', '', 404)));
    await open();
    expect(page().textContent).toContain('PASSPORT.NOT_FOUND');
  });
});
