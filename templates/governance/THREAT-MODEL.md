# Threat model: {{name}}

<!-- threat-model-format: 1 -->

Written {{created}} from the dashboard-designs base. Update it in the same change as any new route, role, secret, integration or public path. A reviewer checks each change against the invariants below.

## System

{{description}}. A Next.js app on Coolify (Docker, `compose.yaml`) with one database (`DATABASE_URL`) and Redis (`REDIS_URL`) for rate limits. better-auth handles sign-in; API keys serve machines.

## Principals

- P1 Internet: anyone who can reach the host. Controls every request part. Trusted for nothing.
- P2 Signed-in user: a valid better-auth session with role `user`. Trusted for what `can()` grants `user`.
- P3 Admin: a session with role `admin`. Trusted for everything in the permission statement.
- P4 Machine: a caller with an API key. Trusted only for the key's own permissions.
- P5 Operator: Coolify env, database and Redis access. Trusted for everything.

## Assets

- A1 User accounts and sessions: each session cookie is a full account.
- A2 Secrets: `BETTER_AUTH_SECRET`, `DATABASE_URL`, `REDIS_URL`, `CRON_SECRET`, API keys.
- A3 App data in the database. List what it holds and who it belongs to here.
- A4 The audit log: it must stay append-only.

## Wanted (findings we want reported)

- W1 Data read or changed without the permission `can()` requires. Where: S2, S3.
- W2 A secret, cookie, API key or email in a response, a log line or the client bundle. Where: all.
- W3 Sign-in, session or API key forgery or reuse. Where: S4.
- W4 A redirect off-site through `?next=`. Where: S1, S4.
- W5 Cross-site writes (CSRF) on a cookie-authenticated route or action. Where: S2, S3.

## Not wanted (accepted)

- N1 The proxy checks only that a session cookie exists. Reason: pages and routes verify the session themselves; the proxy saves a database read per navigation.
- N2 CSP allows `script-src 'self' 'unsafe-inline'` with no nonce. Reason: nonces force per-request rendering and break Cache Components prerendering.
- N3 `/api/client-error` and `/api/vitals` are public. Reason: crashes on the sign-in page matter. Both are size-capped, schema-checked and rate-limited per IP, and browser text is logged at `warn` only.
- N4 Inbound `x-request-id` and `cf-ray` are reused only when `TRUST_REQUEST_ID=true` and the value is safe; otherwise every request gets a fresh UUID. Turn it on only behind a proxy that sets the header (Cloudflare). Reason: a trusted id only labels log lines, but a caller-chosen one could tie unrelated requests together.
- N5 Metrics counters are per process and reset on deploy (Coolify). On Cloudflare they go to Analytics Engine, which samples under load.
- N6 On Cloudflare, rate limits use Workers KV, which is eventually consistent, has no atomic increment and takes about one write per second per key: a burst can pass a limit by a wide margin (sign-in included). Reason: exact limits need Durable Objects, outside the base. Put Cloudflare WAF rate limiting rules in front of `/api/auth/*` in production.
- N8 Any signed-in user, and their API keys, may call `POST /api/ai/summarize` (`ai:use`, 10 per minute each). Workers AI bills per use: remove `ai:use` from the `user` role if that cost is unwanted.
- N7 On D1, reads inside `transaction()` see the data from before the transaction; its writes commit together as one batch.

## Validation

- V1 A finding names the request, the principal (P1-P4) that sends it, and the code path to the read, write or leak.
- V2 Prove it with a Vitest test under `tests/` (in-memory database), then fix it in the same change.

## Surfaces

### S1 Proxy and headers

- paths: `src/proxy.ts`, `src/lib/auth/public-paths.ts`, `src/constants/security-headers.ts`, `next.config.ts`
- reached by: P1-P4
- invariants:
  - I1 A page outside `PUBLIC_PATHS` without a session cookie redirects to `/sign-in`, and `next` is always a same-origin path (`safeNext`). The proxy is a convenience, not the gate: its matcher skips static-looking paths (`.png`, `.txt` and so on), so pages and routes check the session themselves (I3, I4).
  - I2 Every response, the proxy's redirects included, carries the security headers.

### S2 Pages and server actions

- paths: `src/app/**/page.tsx`, `src/lib/action.ts`
- reached by: P2, P3
- invariants:
  - I3 Every page that reads data calls `requirePageUser` first. Every action runs through `action()`: it needs a signed-in user (never an API key) and the permission it names; `permission: null` means any signed-in user and must be a deliberate choice.

### S3 API routes

- paths: `src/app/api/**/route.ts`, `src/lib/http/define-route.ts`
- reached by: P1-P4
- invariants:
  - I4 Every route is built with `defineRoute`, which checks cross-site writes, the actor, the permission, the rate limit and the body size before the handler runs.
  - I5 `public` routes are listed here with their reason: `/api/health`, `/api/ready`, `/api/client-error`, `/api/vitals`.
  - I6 `/api/metrics` needs an API key with `metrics:read`.

### S4 Auth

- paths: `src/lib/auth/`, `src/app/api/auth/[...all]/route.ts`
- reached by: P1-P4
- invariants:
  - I7 Every permission check goes through `can()`; roles and the statement live only in `permissions.ts`.
  - I8 API keys carry their own permissions and never inherit their creator's role.

### S5 Cron and service routes

- paths: routes using the bearer guard
- reached by: P5's scheduler
- invariants:
  - I9 They compare `CRON_SECRET` in constant time and answer 503 when it is unset.

### S6 Service worker

- paths: `src/app/sw.js/route.ts`, `src/lib/pwa/service-worker.ts`
- reached by: every browser
- invariants:
  - I10 It caches only `/_next/static/` and its own offline page; never HTML, API or auth responses.

## Global invariants

- G1 Log only through `logger` or `reportError`; redaction runs on every line.
- G2 No feature code imports a database driver; only `src/lib/db/adapter.ts` does.
- G3 On Cloudflare, only `src/lib/cloudflare/` imports `@opennextjs/cloudflare` or `cloudflare:*`; secrets (`BETTER_AUTH_SECRET`, `CF_ANALYTICS_TOKEN`) are Worker secrets, never `wrangler.jsonc` vars. The analytics token is read-only (Account Analytics Read), and `/admin/metrics` runs only fixed queries.

## Open items

- List gaps here with an owner and a date.
