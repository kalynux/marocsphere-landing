/** The locale numbers and dates are written in. Arabic as in Morocco: with the digits 0 to 9. */
export function localeOf(lang: string | null | undefined): string {
  switch (lang) {
    case 'ar': return 'ar-MA';
    case 'en': return 'en-GB';
    default: return 'fr-FR';
  }
}

/** A wait in words ("45 seconds", "4 minutes", "2 hours"), rounded up, never "0". */
export function waitText(seconds: number, lang: string | null | undefined): string {
  const s = Math.max(1, Math.ceil(seconds));
  const minutes = Math.ceil(s / 60);
  const [value, unit] = s < 60 ? [s, 'second'] : minutes < 90 ? [minutes, 'minute'] : [Math.ceil(s / 3600), 'hour'];
  return new Intl.NumberFormat(localeOf(lang), { style: 'unit', unit, unitDisplay: 'long' }).format(value);
}
