import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { tap } from 'rxjs';
import { reportFromBrowser } from '../errors/error-report';
import { API_ORIGIN } from './api-origin';
import { Session } from '../auth/session';

/**
 * Sends the session cookie (`ms_session`, httpOnly, D-40) with every API call, and treats any
 * `401` from a signed-in route as "the session is over". The token itself is never visible to
 * page scripts, so there is nothing else to attach. An answer 500 to 599 is reported to the team
 * here, whatever the page then says of it.
 */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  const origin = inject(API_ORIGIN);
  if (!req.url.startsWith(origin)) return next(req);
  const session = inject(Session);
  const browser = isPlatformBrowser(inject(PLATFORM_ID));
  return next(req.clone({ withCredentials: true })).pipe(
    tap({
      error: (e: unknown) => {
        if (e instanceof HttpErrorResponse && e.status === 401 && !req.url.includes('/api/auth/')) {
          session.ended();
        }
        if (browser && e instanceof HttpErrorResponse && e.status >= 500) reportFromBrowser(e);
      },
    }),
  );
};
