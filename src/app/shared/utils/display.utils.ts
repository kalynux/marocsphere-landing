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

/** Minutes as "2 h", "1 h 30", "45 min". */
export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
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
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** An ISO date as a relative label ("Il y a 5 min", "Hier", …). */
export function timeAgo(date: string | Date | null | undefined): string {
  if (!date) return '';
  const then = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(then.getTime())) return '';
  const minutes = Math.floor((Date.now() - then.getTime()) / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hier';
  if (days < 7) return `Il y a ${days} j`;
  return then.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** For the map's popups: Leaflet takes HTML. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
