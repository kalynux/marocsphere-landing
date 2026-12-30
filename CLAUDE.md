# marocsphere-landing: working notes

Angular 22 SSR · Tailwind 4 · ngx-translate (fr, en, ar; fallback fr) · Node 24. The public site,
the blog, sign-in and sign-up, and the client area of MarocSphere. It talks only to
[marocsphere-api](https://github.com/kalynux/marocsphere-api). `docs/client/` describes every endpoint this
app calls: start with its `README.md`, `basics.md` and `CHANGELOG.md`. It is an unchanged copy of the API
repository's `docs/client/`: never edit it here, copy the folder again when it changes there.

It was ported from the legacy `MarocSphereIntellegent` frontend at Step 4.1 of the restructure.
The plan, decisions (D-n, this app's are D-69) and progress log live in the API repo:
`docs/restructure/RESTRUCTURE-PLAN.md`. Ambiguity stops the work: an unclear business rule goes
to the plan's Open questions, not into a guess.

## Commands

```sh
npm ci
npm start                    # ng serve on :4200, against the API on :8080 (environment.ts)
npm test                     # unit tests (Vitest)
npm run typecheck
npm run check:i18n           # the three languages agree, every key the code names exists,
                             # and no key is left unused
npm run knip                 # no unused file, export or dependency (knip.jsonc)
npx ng build                 # production build (environment.prod.ts), prerenders / and the blog
npm run serve:ssr            # runs the built server on :4000
npm run check:icons          # every icon named in the code ships with the app
npm run icons                # writes src/app/core/icons/icons.json again, after naming a new icon
npm run seo                  # regenerates public/llms.txt and llms-full.txt from the blog
```

The local API: in marocsphere-api, `docker compose -f docker-compose.dev.yml up -d`, then
`run --rm api migrate up` and `run --rm api seed` (needs `SEED_PASSWORD` in its `.env`).

## Layout

```
src/server.ts       Express around Angular: headers, sitemap, static files, pages
src/server/         security.ts (the policy and its nonce), sitemap.ts, server-errors.ts, internal-api.ts
src/app/
├── core/
│   ├── api/        Api (envelope → data, pages → { items, meta }), ApiError (error envelope),
│   │               ErrorTexts (what to tell the visitor), API_ORIGIN (internal origin on the server),
│   │               credentials interceptor
│   ├── auth/       Session (GET /api/account/me), guards, ClientGate (sign-in prompts for visitors),
│   │               the links of the mails, AddressConfirmation (the banner)
│   ├── errors/     reports of unexpected errors to the team
│   ├── i18n/       LanguageService (fr/en/ar, rtl), localeOf and waitText, BundledTranslateLoader
│   │               (the server reads the files)
│   ├── icons/      icons.json, the icons the site shows
│   ├── models/     the API's shapes: account, catalog, commerce, community, engagement, itinerary
│   ├── payments/   PaymentsService: Stripe Payment Element or the fake provider
│   ├── seo/        SeoService (title, meta, canonical, JSON-LD), injectNotFound (404 on the server)
│   └── services/   one per API area: catalog, cart, orders, bookings, client, favorites,
│                   reviews, reports, community, messaging, notifications, assistant, platform (what is
│                   simulated or off), currency (EUR and USD)
├── features/       pages: home, blog, auth, marketplace, product, experience, artisan, guide, landmarks,
│                   trip (a shared one), community (feed, post, groups), cart, checkout, booking,
│                   client/ (today: where the trip stands, home: the assistant at /account/guide, itineraries, posts, bookings, orders, favourites, chat, notifications,
│                   support, profile), not-found
└── shared/         components (headers, cards, community/, photo, gallery, maps, payment panel, dialogs, …), pipes
                    (mad, msDate, msDateTime, msAgo, msDuration), utils (paged lists, item actions,
                    form checks, labels, chat thread, polling, status colours)
```

## Rules

- **Money is integer centimes of MAD.** Show it with the `mad` pipe, never divide by hand.
- **Rendering** (D-69, `app.routes.server.ts`): the landing page and the blog are prerendered;
  the marketplace, products, artisans, guides, experiences, landmarks, the community and shared trips render on the server per request;
  everything else (forms, cart, checkout, the client area) renders in the browser only. A page
  that renders on the server must not touch `window`, `document` or `localStorage` outside
  `isPlatformBrowser` or `afterNextRender`, and answers 404 through `injectNotFound()` when its
  item is missing.
- **The session is an httpOnly cookie** (`ms_session`) the page cannot read. The truth is
  `GET /api/account/me`; every request goes `withCredentials`.
  In euros or dollars it is approximate only: `<app-approx [of]="price" />` beside it; what is paid is in dirhams.
- **Errors**: `ErrorTexts.of(err, { CODE: 'KEY' })` gives the text, with the wait of a limit and the reference of
  a server error, and `<app-form-error [text]>` shows it. Switch on `ApiError.from(err).code`; never show the
  API's English message to a visitor. A list read page by page is a `pagedList` with `<app-list-foot>`.
- **Error reports** (`docs/client/error-reports.md`): what nobody expected goes to the team through
  `core/errors/error-report.ts`, from the browser and from the server. Never put a name, an email or anything
  typed in an error's message; an address goes through `safePath`, which drops the secret of a shared trip.
- **The security policy** (`src/server/security.ts`, `docs/client/security-headers.md`) names every address a page
  may load from: a new one goes there in the same release as what needs it. An icon ships with the app:
  `npm run icons` after naming one. Never an inline script without the nonce. `ng serve` sends no policy: check a
  change on the production build.
- **The sitemap** is written by the server from the API. A new kind of public page goes in `src/server/sitemap.ts`.
- **What is off**: `PlatformService.assistantOff()` takes everything of the assistant off the pages, `communityOff()`
  the community: its menu entries and blocks go, its pages show "not found".
- **Community** (`docs/client/community.md`): the server and a visitor read the public routes, a signed-in client the same
  lists on their own (`liked`, `mine`, `joined`, without the people they blocked): `CommunityService` chooses. A post is plain
  text, never HTML. A post's page is `noindex` and not in the sitemap, and stays out of `robots.txt`, or a crawler could not
  read the `noindex`; the groups are indexed.
- **A picture of the device** is shown through `smallPicture`: the security policy allows no `blob:` image.
- **Translations**: every visible string is a key in `public/assets/i18n/{fr,en,ar}.json`.
  Keys built at run time (`'ORDER_STATUS.' + status`, `'CATEGORY.' + p.category`, the lookup
  tables of `product-details.ts`) are listed in `scripts/check-i18n.mjs` (DYNAMIC), so the
  check sees them: add a new value there too, or the check calls its key unused. CI and the
  Dockerfile run the check.
- **Notifications** are translated here from their `kind` and `data` (`NOTIF_KIND.*`); the API's
  stored French text is the fallback for an unknown kind.
- **Real data only.** No stand-in reviews, figures or profiles: an empty section is hidden.
  The home page's craft showcase is illustration: no rating, price or stock on it.
- **A promise to the buyer comes from the data**: "handmade", a sustainability badge, "ships abroad" show only when the
  product or the artisan has them (`features/product/claims.spec.ts`). No "fair trade" or "verified" without a proof.
- **No street router**: a day of a trip is a dashed line between its stops. The free public one refuses this use (about
  10 requests a minute for the whole site); another needs its address in the security policy.
- **No secret in this repo, which is public.** `src/environments/*.ts` ship to every browser:
  the API URL, the site URL, the dashboard URLs and the Stripe *publishable* key, nothing else.
  No `.env` file. No local paths or machine names in committed files.
- **Third parties**: no new hot-linked images or CDNs. Avatars are a local SVG (no name leaves
  the site); Leaflet and Iconify are npm packages; images live in `public/images`.
  Fonts are npm `@fontsource` packages imported in `styles.css` (Inter, JetBrains Mono, Tajawal).
- **Styles**: Tailwind and its theme are imported once, in `styles.css`. A component stylesheet
  never imports Tailwind again: each copy reset the font inside it to the system one and weighed
  60 kB. Element defaults (`a`, `img`) sit in `@layer base`, so a class on the element wins.
- **The "test site" banner** (`shared/components/test-site-banner`) shows while the API simulates
  payments or shipping (`GET /api/public/platform`, the API's D-73): a preview and a laptop, never
  production. Never switch it with a build flag: the API decides, so it goes by itself at the launch.

## Deploy

`Dockerfile` (multi-stage, non-root, `HEALTHCHECK /healthz`), `deploy/docker-compose.prod.yml`
(Traefik, `www.marocsphere.com` canonical, the bare domain redirects) and `deploy/README.md`.
`release.yml` pushes `ghcr.io/<owner>/marocsphere-landing` (`test` from main, `production` and
`latest` from production, `sha-xxxxxxx` always).
