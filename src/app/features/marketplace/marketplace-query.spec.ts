import { convertToParamMap } from '@angular/router';
import { NO_FILTERS, activeCount, readFilters, toQuery, writeFilters } from './marketplace-query';

const read = (params: Record<string, string>) => readFilters(convertToParamMap(params));

describe('the marketplace address', () => {
  it('opens on the experiences, without filters', () => {
    expect(read({})).toEqual({ ...NO_FILTERS, tab: 'experiences' });
    expect(read({ tab: 'nothing' }).tab).toBe('experiences');
  });

  it('is read back as it was written', () => {
    const f = read({ tab: 'products', q: 'tapis', category: 'CARPETS_RUGS', offering: 'SALE', min: '100', max: '900', sort: 'price_asc' });
    const params = Object.fromEntries(Object.entries(writeFilters(f)).filter(([, v]) => v !== null).map(([k, v]) => [k, String(v)]));
    expect(read(params)).toEqual(f);
  });

  it('asks the API in centimes', () => {
    expect(toQuery(read({ min: '100', max: '250' }))).toMatchObject({ minPrice: 10000, maxPrice: 25000 });
    expect(toQuery(read({ min: '250', max: '100' }))).toMatchObject({ minPrice: 10000, maxPrice: 25000 });
  });

  it('leaves out what the API refuses', () => {
    expect(read({ tab: 'artisans', craft: 'Poterie' }).craft).toBeNull();
    expect(read({ tab: 'artisans', craft: 'POTTERY' }).craft).toBe('POTTERY');
    expect(read({ sort: 'rating' }).sort).toBeNull();
    expect(read({ min: 'abc' }).min).toBeNull();
    expect(read({ category: 'CARPETS_RUGS' }).category).toBeNull();
    expect(read({ tab: 'artisans', cooperative: 'x' }).cooperative).toBeNull();
  });

  it('sorts products by price only once "buy" or "workshop" is chosen', () => {
    expect(read({ tab: 'products', sort: 'price_asc' }).sort).toBeNull();
    expect(read({ tab: 'products', sort: 'price_asc', offering: 'WORKSHOP' }).sort).toBe('price_asc');
    expect(read({ sort: 'price_asc' }).sort).toBe('price_asc');
  });

  it('keeps only the filters of the list shown', () => {
    const f = read({ tab: 'guides', city: 'Fès', category: 'CULTURAL', q: 'x' });
    expect(f).toEqual({ ...NO_FILTERS, tab: 'guides', city: 'Fès' });
    expect(activeCount(f)).toBe(1);
  });
});
