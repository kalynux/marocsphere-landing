import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { HTTP_TRANSFER_CACHE_ORIGIN_MAP } from '@angular/common/http';
import { provideTranslateLoader } from '@ngx-translate/core';
import { API_ORIGIN } from '@core/api/api-origin';
import { BundledTranslateLoader } from '@core/i18n/bundled-translate-loader';
import { environment } from '@env/environment';

/**
 * Server-side renders read the API over the Docker network when `API_INTERNAL_URL` is set
 * (deploy/docker-compose.prod.yml), instead of leaving the host and coming back through
 * Traefik. Read at run time; the browser always uses the public `environment.apiUrl`.
 */
const internalApi = (process.env['API_INTERNAL_URL'] ?? '').trim().replace(/\/+$/, '');

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: API_ORIGIN, useValue: internalApi || environment.apiUrl },
    provideTranslateLoader(BundledTranslateLoader),
    // The browser re-uses what the server fetched (hydration transfer cache) even though the
    // server asked the internal origin.
    ...(internalApi && internalApi !== environment.apiUrl
      ? [{ provide: HTTP_TRANSFER_CACHE_ORIGIN_MAP, useValue: { [internalApi]: environment.apiUrl } }]
      : []),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
