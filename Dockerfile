# syntax=docker/dockerfile:1
#
# The public site, the blog, sign-in and the client area: an Angular SSR server (Node + Express).
# It has to run a server, not sit behind nginx: the marketplace, products, artisans, guides and
# experiences are rendered per request from the API, for search engines and link previews.
#
# ⚠ BUILT IN CI, NEVER ON THE HOST. release.yml builds this on GitHub's runners and pushes it to
#   GHCR; Dokploy only pulls (same model as marocsphere-api and wi-mall).
#
# Node 24 is pinned in four places that must agree: here, .nvmrc, package.json `engines`, and
# the workflows.

# ─── Stage 1: dependencies ───────────────────────────────────────────────────
# Split from the build so a source-only change reuses the install layer.
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Exactly the lockfile, and a failure if package.json disagrees with it.
RUN npm ci

# ─── Stage 2: build ──────────────────────────────────────────────────────────
FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# A missing translation shows the raw key to visitors; refuse to build one.
RUN node scripts/check-i18n.mjs
# An icon that is not in the app shows nothing: the security policy blocks Iconify's server.
RUN node scripts/icons.mjs
# The production configuration swaps in src/environments/environment.prod.ts and prerenders
# the landing page and the blog. The landing page asks the API for reviews while prerendering
# and falls back to its own when the API cannot be reached, so the build does not need it.
#
# RELEASE is the image's own tag (`sha-1a2b3c4`, from release.yml): the error reports name it, so a
# line of the minified files can be found again. Last, so a new value reuses the layers above.
ARG RELEASE=
RUN npx ng build --configuration production --define "APP_RELEASE='${RELEASE}'"

# ─── CONFIGURATION GUARD ─────────────────────────────────────────────────────
# Prove the bundle was built with environment.prod.ts. A build that skipped the file
# replacement still SUCCEEDS, pointed at http://localhost:8080, and fails only in visitors'
# browsers. Check for the production host's PRESENCE, not for localhost's absence.
RUN grep -rq "api[.]marocsphere[.]com" dist/landing/browser || ( \
      echo "FATAL: the production API host is not in the browser bundle."; \
      echo "  The production configuration (fileReplacements in angular.json) was not used."; \
      exit 1 )

# ─── Stage 3: run ────────────────────────────────────────────────────────────
FROM node:24-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000
# Heap ceiling BELOW the container's (384 MB in the compose file), so V8 collects hard instead
# of the kernel killing the process and dropping every request in flight.
ENV NODE_OPTIONS=--max-old-space-size=256

# The server build bundles its dependencies (Express included) into server.mjs: the image
# needs no node_modules, only the build output. `node` is the unprivileged user of the image.
COPY --from=build --chown=node:node /app/dist/landing ./dist/landing
USER node

EXPOSE 4000

# Liveness only: /healthz answers from Express without rendering or calling the API. An API
# blip must never restart a site whose landing page and blog need no API at all.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "require('http').get({host:'127.0.0.1',port:process.env.PORT||4000,path:'/healthz'},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "dist/landing/server/server.mjs"]
