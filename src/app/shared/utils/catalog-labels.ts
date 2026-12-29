import { CRAFTS } from '@core/models/catalog';

/** An artisan's craft as a translation key when it is a known code, else as given (an older API sent words). */
export function craftLabelKey(value: string | null | undefined): string {
  if (!value) return 'ARTISAN_PROFILE.DEFAULT_MASTER_ARTISAN';
  return (CRAFTS as readonly string[]).includes(value) ? `CRAFT.${value}` : value;
}

/** Five star slots for a 0–5 rating: 'full', 'half' or 'empty'. */
export function stars(rating: number): Array<'full' | 'half' | 'empty'> {
  return [1, 2, 3, 4, 5].map((i) => (rating >= i ? 'full' : rating >= i - 0.5 ? 'half' : 'empty'));
}
