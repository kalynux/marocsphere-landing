import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { ARTICLES } from '@features/blog/article-content';

export const serverRoutes: ServerRoute[] = [
  // Static editorial content: every article is written into HTML at build time.
  {
    path: 'blogs/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => ARTICLES.map((a) => ({ slug: a.slug })),
    // An unknown slug renders on the server: "article not found" with a 404 status.
    fallback: PrerenderFallback.Server,
  },
  // The landing page holds no per-visitor data: built once.
  { path: '', renderMode: RenderMode.Prerender },

  // The public marketplace: rendered per request from the API, for search engines and previews.
  { path: 'marketplace', renderMode: RenderMode.Server },
  { path: 'products/:id', renderMode: RenderMode.Server },
  { path: 'experiences/:id', renderMode: RenderMode.Server },
  { path: 'artisans/:id', renderMode: RenderMode.Server },
  { path: 'guides/:id', renderMode: RenderMode.Server },
  { path: 'landmarks', renderMode: RenderMode.Server },
  { path: 'landmarks/:id', renderMode: RenderMode.Server },
  { path: 'passport/:number', renderMode: RenderMode.Server },
  { path: 'partner-space', renderMode: RenderMode.Client },
  { path: 'work-with-us', renderMode: RenderMode.Server },
  { path: 'departures', renderMode: RenderMode.Server },
  { path: 'departures/:id', renderMode: RenderMode.Server },
  { path: 'community', renderMode: RenderMode.Server },
  { path: 'community/groups', renderMode: RenderMode.Server },
  { path: 'community/groups/:slug', renderMode: RenderMode.Server },
  { path: 'community/travel', renderMode: RenderMode.Server },
  { path: 'community/travel/:id', renderMode: RenderMode.Server },
  { path: 'community/posts/:id', renderMode: RenderMode.Server },
  { path: 'trips/:token', renderMode: RenderMode.Server },

  // Forms, the cart and the whole client area: the browser only. The session cookie belongs to
  // the API, so the server could only ever render the signed-out shell.
  { path: 'login', renderMode: RenderMode.Client },
  { path: 'sign-up', renderMode: RenderMode.Client },
  { path: 'forgot-password', renderMode: RenderMode.Client },
  // The links of the mails: they carry a secret, and act on a click only.
  { path: 'reset-password', renderMode: RenderMode.Client },
  { path: 'verify-email', renderMode: RenderMode.Client },
  { path: 'change-email', renderMode: RenderMode.Client },
  { path: 'stop-emails', renderMode: RenderMode.Client },
  { path: 'cart', renderMode: RenderMode.Client },
  { path: 'checkout', renderMode: RenderMode.Client },
  { path: 'checkout/:checkoutId', renderMode: RenderMode.Client },
  { path: 'book/:type/:id', renderMode: RenderMode.Client },
  { path: 'account', renderMode: RenderMode.Client },
  { path: 'account/**', renderMode: RenderMode.Client },

  // Anything else is the "page not found" page, rendered here so it answers a real 404.
  { path: '**', renderMode: RenderMode.Server },
];
