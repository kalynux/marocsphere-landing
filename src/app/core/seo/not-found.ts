import { REQUEST, RESPONSE_INIT, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router } from '@angular/router';

/**
 * For a server-rendered page whose item is missing: answer 404 (so crawlers drop it) and ask
 * robots not to index it. Call in an injection context; returns the function to call later.
 *
 * Not on a redirect: a legacy address (`/product-details/:id`) renders the page it points to,
 * and a redirect cannot carry a 404 (the server would fail with a 500). The server answers the
 * redirect; the 404 comes when the browser asks for the new address.
 */
export function injectNotFound(): () => void {
  const response = inject(RESPONSE_INIT, { optional: true });
  const request = inject(REQUEST, { optional: true });
  const router = inject(Router);
  const meta = inject(Meta);
  return () => {
    const asked = request ? decodeURI(new URL(request.url).pathname) : null;
    const shown = decodeURI(router.url.split(/[?#]/)[0]);
    if (response && (asked === null || asked === shown)) response.status = 404;
    meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
  };
}
