# Deploying marocsphere-landing

The image is built by `.github/workflows/release.yml` and pushed to GHCR. The server only pulls it.

| Branch / tag | Image tags |
|---|---|
| `main` | `test`, `sha-xxxxxxx` |
| `production` | `production`, `latest`, `sha-xxxxxxx` |
| `v*` tag | `<tag>`, `sha-xxxxxxx` |

## Dokploy service

1. Create a **Compose** service, source type **Raw**, and paste `docker-compose.prod.yml`.
2. In the **Environment** tab, set:

   | Variable | Value | Required |
   |---|---|---|
   | `GHCR_OWNER` | the GitHub account that owns the image, lowercase | yes |
   | `LANDING_TAG` | `production`, or `sha-xxxxxxx` to pin a build | no (default `production`) |
   | `SITE_HOST` | `www.marocsphere.com` | no |
   | `SITE_HOST_APEX` | `marocsphere.com` | no |
   | `API_INTERNAL_URL` | `http://marocsphere-api:8080`; leave it empty to use the public API | no |
   | `NG_ALLOWED_HOSTS` | extra host names the server may answer for, comma-separated | no |
   | `SITE_INDEXING` | `off` on a preview (D-73): every answer says `noindex`; `on` in production | no (default `on`) |
   | `CSP` | `report`: the browser only tells what the security policy would block; `enforce`: it blocks it | no (default `report`) |
   | `HSTS_SECONDS` | how long browsers use https only for this name: `86400` on the preview; `0` makes them forget | no (default one year) |

   No secret is needed: the site holds none. The Stripe **publishable** key, the API URL and
   the dashboard URLs are in `src/environments/environment.prod.ts`, so changing them takes a
   new image.
3. Nothing to set up for GHCR: the repository and its image are public, so the host pulls
   without a login (checked 2026-12-24).
4. Deploy **without** `--build`.

## DNS

`www.marocsphere.com` and `marocsphere.com` both point at the host. The bare domain only
redirects to `https://www.marocsphere.com` with the same path.

If Cloudflare proxies the domain: set SSL/TLS to **Full (strict)**. On Flexible, Cloudflare asks
the server over HTTP, the server redirects to HTTPS, and the two loop. Do not add a "Cache
Everything" rule: a cached HTML page names the asset bundle of the build it came from.

## The API must allow this site

In marocsphere-api's env file, `CORS_ALLOWED_ORIGINS` must include `https://www.marocsphere.com`,
and the session cookie must reach `api.marocsphere.com` from it (marocsphere-api `deploy/README.md`).

## Checking a deploy

```sh
curl -sI https://www.marocsphere.com/healthz            # 200, "ok"
curl -sI https://marocsphere.com/blogs/x                 # 301 → https://www.marocsphere.com/blogs/x
curl -s  https://www.marocsphere.com/marketplace | grep -c '<app-root'   # server-rendered HTML
```

## The security headers

Every page carries a policy that names the only addresses it may load from (`src/server/security.ts`,
`docs/client/security-headers.md`). Go in this order:

1. On the preview, leave `CSP` at `report`. Open every page as a visitor and as a client, with the browser's
   console open: it names what the policy would block. Correct the site or the policy.
2. Still on the preview, set `CSP=enforce` and open every page again, Stripe's card form and the map included.
3. Then only, `CSP=enforce` in production.

```sh
curl -sI https://www.marocsphere.com/ | grep -i 'security-policy\|strict-transport\|x-frame'
```

What a visitor's browser blocks reaches the team as an error report (`ContentSecurityPolicyViolation`).

## The sitemap

The server writes `/sitemap.xml` from the API and keeps it 50 minutes. Just after a start, while the API does
not answer, it says `503` with `Retry-After`. With `SITE_INDEXING=off` it is a `404`.

```sh
curl -s https://www.marocsphere.com/sitemap.xml | grep -c '<loc>'
```

## A preview (D-73)

While the API runs its stand-ins (`APP_ENV=preview`: fake payments and carrier), every page
shows a "test site" banner, read from the API (`GET /api/public/platform`); nothing to set here
for it. Set `SITE_INDEXING=off` so search engines do not list pages whose data is wiped before
the launch, and check it:

```sh
curl -sI https://www.marocsphere.com/ | grep -i x-robots-tag   # noindex, nofollow
```

At the switch to production, set `SITE_INDEXING=on` (or remove it) and deploy again.

## Rolling back

Put the previous `sha-xxxxxxx` (each release run prints its own in the run summary) in
`LANDING_TAG` and deploy again.
