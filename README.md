# marocsphere-landing

The public website of MarocSphere: the landing page, the travel blog, the marketplace of
experiences, local guides and artisans' work, sign-in and sign-up, and the client area
(bookings, orders, favourites, messages, notifications, support, profile, the AI assistant).

Angular 22 with server-side rendering, Tailwind 4, and French, English and Arabic.
It calls [marocsphere-api](https://github.com/kalynux/marocsphere-api).

## Run it locally

Needs Node 24 (`.nvmrc`) and the API running on `http://localhost:8080`
(see marocsphere-api's README).

```sh
npm ci
npm start            # http://localhost:4200
```

Production build and server:

```sh
npx ng build
npm run serve:ssr    # http://localhost:4000
```

## Checks

```sh
npm run typecheck
npm run check:i18n
npm run knip
npm test
```

## Deploy

See [deploy/README.md](deploy/README.md).
