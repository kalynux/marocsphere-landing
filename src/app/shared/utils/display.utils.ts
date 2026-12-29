/** Small display helpers shared by the pages. */

export function fullName(firstName: string | null | undefined, lastName: string | null | undefined): string {
  return `${firstName ?? ''} ${lastName ?? ''}`.trim();
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

const AVATAR_COLOURS = ['#B63739', '#C9A227', '#2F6F62', '#3B5B92', '#8E5B3A', '#6B4E9B', '#2D7D9A'];

/**
 * An avatar drawn here, as an SVG data URL with the person's initials. (The legacy app asked
 * ui-avatars.com, which sent every name it displayed to a third party.)
 */
export function avatarUrl(name: string | null | undefined): string {
  const text = initials(name);
  let hash = 0;
  for (const ch of name ?? '') hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  const colour = AVATAR_COLOURS[Math.abs(hash) % AVATAR_COLOURS.length];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">` +
    `<rect width="96" height="96" fill="${colour}"/>` +
    `<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Inter,Arial,sans-serif" ` +
    `font-size="38" font-weight="600" fill="#fff">${text.replace(/[<>&"]/g, '')}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** The image URL the API gave, or a local placeholder. The API always sends absolute URLs. */
export function imageOr(url: string | null | undefined, fallback = '/images/marrakech1.png'): string {
  return url || fallback;
}

/** A centime amount (`45000`) as MAD for display (`450 MAD`, `450,50 MAD`). */
export function formatMad(centimes: number | null | undefined, locale = 'fr-FR'): string {
  if (centimes === null || centimes === undefined) return '';
  const value = centimes / 100;
  const text = new Intl.NumberFormat(locale, {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${text} MAD`;
}

/** Minutes as "2 h", "1 h 30 min", "45 min", in the words of the language. */
export function formatDuration(minutes: number | null | undefined, locale = 'fr-FR'): string {
  if (!minutes) return '';
  const unit = (value: number, name: 'hour' | 'minute') => new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'short' }).format(value);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? unit(h, 'hour') : '', m ? unit(m, 'minute') : ''].filter(Boolean).join(' ');
}

/** An ISO date in the Moroccan time zone, where every session takes place. */
export function formatDateTime(iso: string | null | undefined, locale = 'fr-FR', timeZone = 'Africa/Casablanca'): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(locale, { timeZone, dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDate(iso: string | null | undefined, locale = 'fr-FR'): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(locale, { timeZone: 'Africa/Casablanca', day: 'numeric', month: 'short', year: 'numeric' });
}

/** An ISO date as a relative label ("5 minutes ago", "yesterday"), then the day after a week. */
export function timeAgo(date: string | null | undefined, locale = 'fr-FR'): string {
  if (!date) return '';
  const then = new Date(date).getTime();
  if (Number.isNaN(then)) return '';
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const minutes = Math.max(0, Math.floor((Date.now() - then) / 60_000));
  if (minutes < 1) return relative.format(0, 'second');
  if (minutes < 60) return relative.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relative.format(-hours, 'hour');
  const days = Math.floor(hours / 24);
  return days < 7 ? relative.format(-days, 'day') : formatDate(date, locale);
}

/** For the map's popups: Leaflet takes HTML. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
