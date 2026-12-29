import { ApplicationConfig, ErrorHandler, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { HTTP_TRANSFER_CACHE_ORIGIN_MAP } from '@angular/common/http';
import { provideTranslateLoader } from '@ngx-translate/core';
import { API_ORIGIN } from '@core/api/api-origin';
import { BundledTranslateLoader } from '@core/i18n/bundled-translate-loader';
import { environment } from '@env/environment';
import { internalApi } from '../server/internal-api';
import { ServerErrorHandler } from '../server/server-errors';



const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: API_ORIGIN, useValue: internalApi || environment.apiUrl },
    provideTranslateLoader(BundledTranslateLoader),
    { provide: ErrorHandler, useClass: ServerErrorHandler },
    // The browser re-uses what the server fetched (hydration transfer cache) even though the
    // server asked the internal origin.
    ...(internalApi && internalApi !== environment.apiUrl
      ? [{ provide: HTTP_TRANSFER_CACHE_ORIGIN_MAP, useValue: { [internalApi]: environment.apiUrl } }]
      : []),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
