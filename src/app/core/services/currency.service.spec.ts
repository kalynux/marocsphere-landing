import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { Api } from '../api/api';
import { CurrencyService } from './currency.service';

const plain = (text: string) => text.replace(/\s/g, ' ');

function service(answer: Observable<unknown>): CurrencyService {
  TestBed.configureTestingModule({ providers: [{ provide: Api, useValue: { get: () => answer } }] });
  return TestBed.inject(CurrencyService);
}

describe('CurrencyService', () => {
  // The test environment has no storage of its own.
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('rounds to the unit, with cents below ten', () => {
    const currency = service(of({ rates: { EUR: 0.0905, USD: 0.0968 }, attribution: null }));
    expect(currency.convert(35000, 'fr-FR')).toBe('');
    currency.choose('EUR');
    expect(plain(currency.convert(35000, 'fr-FR'))).toBe('32 €');
    expect(plain(currency.convert(3000, 'fr-FR'))).toBe('2,72 €');
    expect(currency.convert(0, 'fr-FR')).toBe('');
  });

  it('shows dirhams only without rates, even for who chose euros before', () => {
    localStorage.setItem('ms_currency', 'EUR');
    const currency = service(of(null));
    expect(currency.currency()).toBe('MAD');
    expect(currency.choices()).toEqual(['MAD']);
    expect(currency.convert(35000, 'fr-FR')).toBe('');
  });

  it('keeps the choice for the next visit, and survives an API that does not answer', () => {
    service(of({ rates: { USD: 0.1 }, attribution: null })).choose('USD');
    TestBed.resetTestingModule();
    expect(service(of({ rates: { USD: 0.1 }, attribution: null })).currency()).toBe('USD');
    TestBed.resetTestingModule();
    expect(service(throwError(() => new Error('down'))).currency()).toBe('MAD');
  });
});
