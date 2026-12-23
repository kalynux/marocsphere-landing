import { RESPONSE_INIT, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

/**
 * For a server-rendered page whose item is missing: answer 404 (so crawlers drop it) and ask
 * robots not to index it. Call in an injection context; returns the function to call later.
 */
export function injectNotFound(): () => void {
  const response = inject(RESPONSE_INIT, { optional: true });
  const meta = inject(Meta);
  return () => {
    if (response) response.status = 404;
    meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
  };
}
