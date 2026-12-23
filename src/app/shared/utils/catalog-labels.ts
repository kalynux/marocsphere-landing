import { PRODUCT_CATEGORIES } from '@core/models/catalog';

/** A craft or product category as a translation key when it is a known code, else as given. */
export function craftLabelKey(value: string | null | undefined): string {
  if (!value) return 'ARTISAN_PROFILE.DEFAULT_MASTER_ARTISAN';
  return (PRODUCT_CATEGORIES as readonly string[]).includes(value) ? `CATEGORY.${value}` : value;
}

/** Five star slots for a 0–5 rating: 'full', 'half' or 'empty'. */
export function stars(rating: number): Array<'full' | 'half' | 'empty'> {
  return [1, 2, 3, 4, 5].map((i) => (rating >= i ? 'full' : rating >= i - 0.5 ? 'half' : 'empty'));
}
