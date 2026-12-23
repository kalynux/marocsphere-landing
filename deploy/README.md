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

   No secret is needed: the site holds none. The Stripe **publishable** key, the API URL and
   the dashboard URLs are in `src/environments/environment.prod.ts`, so changing them takes a
   new image.
3. Make sure the host can pull from GHCR (Dokploy → Registry, a token with `read:packages`),
   as for marocsphere-api.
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

## Rolling back

Put the previous `sha-xxxxxxx` (each release run prints its own in the run summary) in
`LANDING_TAG` and deploy again.
