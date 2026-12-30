import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { ARTICLES } from './app/features/blog/article-content';
import { environment } from './environments/environment';
import { internalApi } from './server/internal-api';
import { COMMON_HEADERS, securePage } from './server/security';
import { reportFromServer } from './server/server-errors';
import { Sitemap, readGroups, readSitemapPage } from './server/sitemap';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.set(COMMON_HEADERS);
  next();
});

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

const sitemapApi = internalApi || environment.apiUrl;
const sitemap = new Sitemap(
  environment.siteUrl,
  ['/', '/marketplace', '/landmarks', '/cooperatives', '/departures', '/work-with-us', ...ARTICLES.map((a) => `/blogs/${a.slug}`)],
  (kind, page) => readSitemapPage(sitemapApi, kind, page),
  () => readGroups(sitemapApi),
);

/** Which pages exist, for search engines (docs/client/sitemap.md). None on a preview. */
app.get(/^\/sitemap(-\d+)?\.xml$/, async (req, res) => {
  const file = process.env['SITE_INDEXING'] === 'off' ? { ready: true } : await sitemap.file(req.path.slice(1));
  if (!file.ready) {
    res.status(503).set({ 'Retry-After': '120', 'Cache-Control': 'no-store' }).type('text/plain').send('Not ready yet');
  } else if (!file.body) {
    res.status(404).type('text/plain').send('Not found');
  } else {
    res.set('Cache-Control', 'public, max-age=300').type('application/xml').send(file.body);
  }
});

/** A file name with a build hash (`main-ABCD1234.js`) never changes: cache it for a year. */
const HASHED = /-[A-Z0-9]{8}\.(js|mjs|css)$/;

const files = express.static(browserDistFolder, {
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
});
// A page asked by its file name (`/index.html`) is Angular's too: here it would go out without its nonce, and cached.
app.use((req, res, next) => (req.path.endsWith('.html') ? next() : files(req, res, next)));

/**
 * `CSP=enforce`: the browser blocks what the policy does not allow. Anything else: it only reports it, to the
 * console and to the team. `ng serve` sends no policy.
 */
const ENFORCE_CSP = process.env['CSP'] === 'enforce';

async function secured(response: Response): Promise<Response> {
  if (!environment.production || !response.headers.get('Content-Type')?.includes('text/html')) return response;
  const page = securePage(await response.text(), response.headers, randomBytes(16).toString('base64'), environment.apiUrl, ENFORCE_CSP);
  return new Response(page.html, { status: response.status, statusText: response.statusText, headers: page.headers });
}

/** Everything else: the Angular application (prerendered, server-rendered or the CSR shell). */
app.use((req, res, next) => {
  // A page is never the same twice: its nonce changes. Without this, Angular answers 304 for a prerendered one.
  delete req.headers['if-none-match'];
  angularApp
    .handle(req)
    .then(async (response) => (response ? writeResponseToNodeResponse(await secured(response), res) : next()))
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
