import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { Session, dashboardUrl, isExternal } from './session';

/**
 * The client area: a signed-in CLIENT. A visitor goes to the login, which brings them back
 * (`?next=`); another role goes to its own dashboard.
 */
export const clientGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = inject(Session);
  // Client-area routes render in the browser only (app.routes.server.ts); this is a backstop.
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return false;
  const user = await session.ready();
  if (!user) return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
  if (user.role === 'CLIENT') return true;
  return leaveFor(router, dashboardUrl(user.role));
};

/** Login and sign-up: someone already signed in goes to their dashboard. */
export const guestGuard: CanActivateFn = async () => {
  const router = inject(Router);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;
  const user = await inject(Session).ready();
  if (!user) return true;
  return leaveFor(router, dashboardUrl(user.role));
};

function leaveFor(router: Router, url: string) {
  if (isExternal(url)) {
    window.location.assign(url);
    return false;
  }
  return router.parseUrl(url);
}
