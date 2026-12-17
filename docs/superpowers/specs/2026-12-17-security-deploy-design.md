# Tier 4: security, deploy, PWA design

Approved by David 2026-12-17 ("A, dive in"). Harvest items 37-41 of `2026-12-16-base-harvest.md`.

## Intent

A generated dashboard ships locked down and deployable: one source of security headers, a proxy that keeps signed-out visitors off pages, a Docker image Coolify can run, an installable app with an offline page, and a threat model the next feature is checked against.

## Goals

- `src/constants/security-headers.ts`: `contentSecurityPolicy(dev)`, `securityHeaders(dev)`, used by `next.config.ts` and the proxy's own responses.
- `next.config.ts` template: `output: "standalone"`, `poweredByHeader: false`, headers on every path, plus the scaffold's keys (`cacheComponents`, `partialPrefetching`, Tailwind turbopack rule).
- `src/proxy.ts` (data tier): cookie-only gate. No session cookie on a non-public page: redirect to `/sign-in?next=<path>`.
- `Dockerfile`, `.dockerignore`, `compose.yaml` per database (app, database, Redis).
- PWA: manifest, service worker stamped per build, registered in production only, offline page.
- `THREAT-MODEL.md` in governance.

## Non-goals

- Nonce CSP. Session lookup or permission checks in the proxy. Push notifications. Caching pages or API responses offline.

## Approaches

- **Proxy: cookie only (picked by David).** `getSessionCookie` from `better-auth/cookies`; pages and routes still call `requirePageUser`/`defineRoute`. No database read per navigation; permissions stay in one place.
- Proxy: full session plus a path-to-permission map (cps). Rejected: a read per request and permissions in two places.

## Calls made (Claude's)

- CSP is static with `'unsafe-inline'` scripts: `cacheComponents` prerenders, and nonces force per-request rendering. Dev adds `'unsafe-eval'`. Cost if wrong: an inline-script XSS is not blocked by CSP.
- Headers include `X-Robots-Tag: noindex, nofollow`: dashboards are private. An app with public pages drops it.
- The proxy skips `/api/*`: `defineRoute` already authenticates, and API-key callers send no cookie. It also skips `_next`, static files, `/manifest.webmanifest`, `/sw.js`, `/icon.svg`, `/sign-in`, `/sign-up`.
- The offline page lives inside the service worker (as next-kit does), not as an `/offline` route: it must render with no network and no cached HTML.
- The service worker caches only `/_next/static/` and the offline page. Never HTML, API or auth responses.
- SW version: `SOURCE_COMMIT` (Coolify) else the build's start time, read when `/sw.js` is prerendered at build.
- Docker: Bun builds, `node:24-alpine` runs the standalone server as the `node` user; HEALTHCHECK fetches `/api/health` with node. Docker is not installed on the build machine, so the image is reviewed, not built, in the gate.
- Mongo compose runs a one-node replica set (`rs0`) so transactions work.

## Left to the builder

Threat model wording; offline copy; icon artwork (design stage replaces the placeholder `icon.svg`).
