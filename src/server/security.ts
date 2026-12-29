/** What `src/index.html` holds in place of the nonce: Angular copies it to each inline script it writes. */
export const NONCE_PLACEHOLDER = '__CSP_NONCE__';

/** On every answer. Not `no-referrer`: OpenStreetMap refuses its map to a site that does not say who it is. */
export const COMMON_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

/** The client's home asks for the position, Stripe's form for payment. */
const PERMISSIONS = 'camera=(), microphone=(), geolocation=(self), payment=(self "https://js.stripe.com")';

/**
 * The only places a page may load from (docs/client/security-headers.md says why for each). A new address goes
 * here in the same release as what needs it, and only in the directive that needs it.
 */
export function securityPolicy(nonce: string, api: string): string {
  const stripe = 'https://js.stripe.com https://*.js.stripe.com';
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' ${stripe}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: https://images.marocsphere.com https://*.tile.openstreetmap.org`,
    `connect-src 'self' ${api} https://api.stripe.com`,
    `frame-src ${stripe} https://hooks.stripe.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ].join('; ');
}

/**
 * The same page with its own nonce, in its inline scripts and in its policy. `enforce` false only tells the
 * browser what it would block. Never kept by a cache: a nonce is for one answer.
 */
export function securePage(html: string, headers: Headers, nonce: string, api: string, enforce: boolean): { html: string; headers: Headers } {
  const next = new Headers(headers);
  next.set(enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', securityPolicy(nonce, api));
  next.set('Permissions-Policy', PERMISSIONS);
  next.set('Cache-Control', 'private, no-cache');
  // Of the text before the change.
  next.delete('Content-Length');
  next.delete('ETag');
  return { html: html.replaceAll(NONCE_PLACEHOLDER, nonce), headers: next };
}
