import { InjectionToken } from '@angular/core';
import { environment } from '@env/environment';

/**
 * The API origin requests go to, without `/api`.
 *
 * The browser always uses the public `environment.apiUrl`. The SSR server may reach the API
 * over the Docker network instead (`API_INTERNAL_URL`, provided in app.config.server.ts), so
 * a server-side render does not leave the host and come back in through Traefik.
 */
export const API_ORIGIN = new InjectionToken<string>('API_ORIGIN', {
  providedIn: 'root',
  factory: () => environment.apiUrl,
});
