import { Craft } from '@core/models/catalog';

/** The translation key of an artisan's craft. */
export function craftLabelKey(craft: Craft | null | undefined): string {
  return craft ? `CRAFT.${craft}` : 'ARTISAN_PROFILE.DEFAULT_MASTER_ARTISAN';
}
