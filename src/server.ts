import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { reportFromServer } from './server/server-errors';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.disable('x-powered-by');

// Allowed hosts come from angular.json (security.allowedHosts) or NG_ALLOWED_HOSTS; Traefik's
// X-Forwarded-* headers are trusted only when NG_TRUST_PROXY_HEADERS names them (compose file).
const angularApp = new AngularNodeAppEngine();

/** Liveness for the container's HEALTHCHECK: the process answers, nothing else is checked. */
app.get('/healthz', (_req, res) => {
  res.set('Cache-Control', 'no-store').type('text/plain').send('ok');
});

/**
 * `SITE_INDEXING=off` on a preview (D-73): every answer tells search engines not to index it,
 * so they never list pages whose data is wiped before the launch. Anything else, or left out:
 * indexed as usual. Read at start-up; set in the compose file's Environment tab.
 */
if (process.env['SITE_INDEXING'] === 'off') {
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
}

/** A file name with a build hash (`main-ABCD1234.js`) never changes: cache it for a year. */
const HASHED = /-[A-Z0-9]{8}\.(js|mjs|css)$/;

app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, path) => {
      if (HASHED.test(path)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (path.includes('/assets/i18n/')) {
        // Translations change with each release under the same name.
        res.setHeader('Cache-Control', 'public, max-age=300');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  }),
);

/** Everything else: the Angular application (prerendered, server-rendered or the CSR shell). */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch((error: unknown) => {
      reportFromServer(error, req.path);
      next(error);
    });
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = Number(process.env['PORT'] || 4000);
  const server = app.listen(port, (error) => {
    if (error) throw error;
    console.log(`MarocSphere landing listening on http://localhost:${port}`);
  });
  // Finish in-flight requests on a deploy (docker stop sends SIGTERM).
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

/** Used by the Angular CLI (dev server and build). */
export const reqHandler = createNodeRequestHandler(app);
