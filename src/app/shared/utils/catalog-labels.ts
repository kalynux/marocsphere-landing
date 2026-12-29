import { Craft } from '@core/models/catalog';

/** The translation key of an artisan's craft. */
export function craftLabelKey(craft: Craft | null | undefined): string {
  return craft ? `CRAFT.${craft}` : 'ARTISAN_PROFILE.DEFAULT_MASTER_ARTISAN';
}

/** Five star slots for a 0–5 rating: 'full', 'half' or 'empty'. */
export function stars(rating: number): Array<'full' | 'half' | 'empty'> {
  return [1, 2, 3, 4, 5].map((i) => (rating >= i ? 'full' : rating >= i - 0.5 ? 'half' : 'empty'));
}
