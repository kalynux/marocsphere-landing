import { ParamMap, Params } from '@angular/router';
import { Query } from '@core/api/api';
import { CRAFTS, EXPERIENCE_CATEGORIES, PRODUCT_CATEGORIES } from '@core/models/catalog';

export const TABS = ['experiences', 'guides', 'products', 'artisans'] as const;
export type MarketplaceTab = (typeof TABS)[number];

/** What the visitor asks for. It lives in the page's address, so it can be shared, bookmarked and undone with "back". */
export interface MarketplaceFilters {
  tab: MarketplaceTab;
  q: string | null;
  category: string | null;
  offering: 'SALE' | 'WORKSHOP' | null;
  city: string | null;
  language: string | null;
  craft: string | null;
  cooperative: string | null;
  /** Prices in dirhams, as people type them; centimes only in the call. */
  min: number | null;
  max: number | null;
  sort: 'price_asc' | 'price_desc' | null;
}

type Field = Exclude<keyof MarketplaceFilters, 'tab'>;

/** The filters each list has (docs/client: products, experiences, artisans-and-guides). */
export const FIELDS: Record<MarketplaceTab, readonly Field[]> = {
  experiences: ['q', 'category', 'city', 'language', 'min', 'max', 'sort'],
  products: ['q', 'category', 'offering', 'min', 'max', 'sort'],
  guides: ['city', 'language'],
  artisans: ['city', 'craft', 'cooperative'],
};

export const NO_FILTERS: Omit<MarketplaceFilters, 'tab'> = {
  q: null, category: null, offering: null, city: null, language: null, craft: null, cooperative: null, min: null, max: null, sort: null,
};

/**
 * The filters of an address. A value the API would refuse (an old craft typed as text, `sort=rating`,
 * a letter in a price) is left out: an old link shows the list instead of an error.
 */
export function readFilters(params: ParamMap): MarketplaceFilters {
  const tab = oneOf(TABS, params.get('tab')) ?? 'experiences';
  const min = price(params.get('min'));
  const max = price(params.get('max'));
  const offering = oneOf(['SALE', 'WORKSHOP'] as const, params.get('offering'));
  const all: Omit<MarketplaceFilters, 'tab'> = {
    q: text(params.get('q')),
    category: oneOf<string>(tab === 'products' ? PRODUCT_CATEGORIES : EXPERIENCE_CATEGORIES, params.get('category')),
    offering,
    city: text(params.get('city')),
    language: text(params.get('language')),
    craft: oneOf<string>(CRAFTS, params.get('craft')),
    cooperative: /^[0-9a-f]{24}$/.test(params.get('cooperative') ?? '') ? params.get('cooperative') : null,
    // Typed the wrong way round: still the range between the two.
    min: min !== null && max !== null ? Math.min(min, max) : min,
    max: min !== null && max !== null ? Math.max(min, max) : max,
    // A product can have two prices: they sort only once the visitor chose which one.
    sort: tab === 'products' && !offering ? null : oneOf(['price_asc', 'price_desc'] as const, params.get('sort')),
  };
  const kept = FIELDS[tab].map((field) => [field, all[field]]);
  return { ...NO_FILTERS, ...Object.fromEntries(kept), tab };
}

/** The address of these filters: `null` takes a parameter out of it. */
export function writeFilters(f: MarketplaceFilters): Params {
  return { ...f, tab: f.tab === 'experiences' ? null : f.tab };
}

/** The API's query parameters. */
export function toQuery(f: MarketplaceFilters): Query {
  return {
    q: f.q,
    category: f.category,
    offering: f.offering,
    city: f.city,
    language: f.language,
    craftCategory: f.craft,
    cooperativeId: f.cooperative,
    minPrice: f.min === null ? null : f.min * 100,
    maxPrice: f.max === null ? null : f.max * 100,
    sort: f.sort,
  };
}

/** How many filters are on, the search and the order apart. */
export function activeCount(f: MarketplaceFilters): number {
  return FIELDS[f.tab].filter((field) => field !== 'q' && field !== 'sort' && f[field] !== null).length;
}

function oneOf<T extends string>(values: readonly T[], value: string | null): T | null {
  return values.find((v) => v === value) ?? null;
}

function text(value: string | null): string | null {
  return value?.trim().slice(0, 100) || null;
}

function price(value: string | null): number | null {
  return value && /^\d{1,7}$/.test(value) ? Number(value) : null;
}
