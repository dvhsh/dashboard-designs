# Base harvest: patterns from David's projects

Date: 2026-12-16. Status: approved by David 2026-12-16. General dashboards only: nothing osu-specific.

Surveyed: cps dash (primary), ANPR dashboard, Dokimasia, haruhime next-kit, tourney, EGC web, haruhime.trade. Where two projects solve the same problem, one source is picked and the reason is given. Osu-specific code is never ported as-is.

Paths: `cps` = `~/Documents/dev/cps-sh/dash`, `anpr` = `~/Documents/dev/ANPR-chrome/dashboard`, `doki` = `~/Documents/dev/dokimasia/dokimasia`, `nk` = `~/Documents/dev/haruhimemoe/next-kit/src`, `tny` = `~/Documents/dev/haruhimemoe/tourney.haruhime.moe`, `egc` = `~/Documents/dev/evergreencup/web`, `trade` = `~/Documents/dev/haruhime-trade/haruhime.trade`.

## Tier 1: guardrails (architecture tests and gates)

These stop drift. All are regex or text scans, no compiler, fast.

| # | Pattern | Source | Why |
|---|---|---|---|
| 1 | Import-graph engine + boundary rules from a data table | `cps/tests/architecture/import-graph.ts`, `boundaries.test.ts` | Enforces ui, shared, area and lib/app direction from one table |
| 2 | Swallowed errors: every `catch` needs a reason; degraded reads go through `logDegraded`/`fallbackOnError` (which rethrow redirect/notFound) | `cps/tests/architecture/swallowed-errors.test.ts`, `cps/src/lib/observability/degraded.ts` | No silent failures, the most common cleanup |
| 3 | Test mirror: every `lib`/`utils` module with exports has a test; orphan tests fail | `cps/tests/architecture/test-mirror.test.ts` | Keeps the `tests/` tree honest both ways |
| 4 | Cache scope: every `"use cache"` takes a `CacheScope`; auth, session, api-key, audit paths never cache | `cps/tests/architecture/cache-scope.test.ts` | Decided rule, already written |
| 5 | Env example: every key in `env.ts` and every `NEXT_PUBLIC_*` is in `.env.example` with a comment; no real-looking secrets | `cps/tests/architecture/env-example.test.ts` | `.env.example` never drifts |
| 6 | `"use server"` files export only async functions | `cps/tests/architecture/use-server-exports.test.ts` | Next 16 crash that passes build, fails on first click |
| 7 | UI primitives: no raw `<button>`, `<input>`, `<dialog>` outside `components/ui` | `cps/tests/architecture/ui-primitives.test.ts` | Pairs with the component tiers |
| 8 | Every page exports metadata; titles unique | `cps/tests/architecture/metadata.test.ts` | |
| 9 | Every route segment has `loading.tsx` using a shared skeleton with `aria-busy` | `cps/tests/architecture/loading-files.test.ts`, `loading-render.test.tsx` | Consistent streaming |
| 10 | Error boundary inventory: `error.tsx`, `global-error.tsx`, `not-found.tsx` exist where expected | `cps/tests/architecture/boundary-inventory.test.ts` | |
| 11 | No `console.*` outside a reasoned allowlist; matches Biome `noConsole` | `cps/tests/architecture/no-console.test.ts` | Logs go through pino |
| 12 | Allowlists are `Record<path, reason>` and stale entries fail | cps convention | Allowlists only shrink |
| 13 | Strict `biome.json`: next/react/test domains, a11y, Tailwind class sorting, arrow components, test overrides | `doki/biome.json` | Strictest config found |
| 14 | CI: frozen install, `bun audit`, Biome, typegen, tsc, tests, build; plus gitleaks, CodeQL, dependabot | `doki/.github/workflows/` | Strictest gate found; add `bench:compare` |
| 15 | Coverage floor per folder | `tny/vitest.config.ts` | Only project with one |

Already in the base: one component per file, route files compose only, no colocated tests, headers, dependency list, no ESLint/Prettier configs.

## Tier 2: server core

| # | Pattern | Source | Why |
|---|---|---|---|
| 16 | Env: zod, parsed once, production-only required keys, one error listing every bad key, build-time skip that refuses placeholder secrets in production | `anpr/src/lib/env.ts` + `nk/env/server-env.ts` | Merge both: ANPR's shape, next-kit's placeholder guard |
| 17 | Errors: `AppError(code)` with code to HTTP status and code to user copy; `errorLabel` logs name and code, never the message (PII) | `anpr/src/lib/errors.ts` (+ `trade/apps/api/src/lib/errors.ts`) | One envelope for UI, API and MCP |
| 18 | Server action wrapper: session, zod, never throws, `ActionResult<T>` with per-field errors | `anpr/src/lib/action.ts` | Every mutation the same shape |
| 19 | Route wrapper `defineRoute({ auth, permission, limit, body })`: cross-site check, session or API key, permission, rate limit, capped zod body, no-store | generalised from `tny/src/lib/manage-route.ts` + `nk/server/body.ts` | The registry and MCP route reuse it |
| 20 | Capped JSON body: content-type 415, byte cap 413, zod 400 | `nk/server/body.ts` | |
| 21 | Cross-site guard via `Origin` and `Sec-Fetch-Site`, no tokens | `nk/server/cross-site.ts` | |
| 22 | Rate limiter: fixed window, fails open, IETF `RateLimit-*` and `Retry-After`, swappable store; Redis store via `INCRBY` + `EXPIRE NX` | `nk/server/rate-limit.ts`, `counter.ts`; Redis per `trade/apps/api/src/lib/rate-limit.ts` | Same Redis as the cache |
| 23 | Bearer auth for cron and service routes: constant-time, 503 when unconfigured, throttled failures | `nk/server/machine-auth.ts` | |
| 24 | API keys: prefixed, sha256-hashed, display prefix, scopes, last-used stamp, guard with read/write limits | `nk/api-keys/` (mapped onto better-auth's `apiKey` plugin where it overlaps) | Service keys for MCP and agents |
| 25 | Session helpers: `requireUser` (throws), `requirePageUser` (redirects); proxy cookie check is only a hint | `anpr/src/lib/session.ts` | |
| 26 | `safeNext` open-redirect guard | `anpr/src/lib/safe-next.ts` | |
| 27 | Kv interface: Redis (Bun built-in client) or memory, injected clock | `trade/apps/api/src/lib/kv.ts` | One Redis seam for limiter and misc keys |
| 28 | DB client singleton on `globalThis`, `onConnect` once, index builds that cannot crash start-up | `nk/mongo/client.ts`, `indexes.ts` | Pattern for the Mongo and Postgres adapters |
| 29 | Transaction helper that retries on write conflicts with jitter | `tny/src/lib/transaction.ts` | |
| 30 | Audit log: actor, actorKind (user, apiKey, system), action, target, before/after, metadata, at; indexed | `egc/packages/shared/src/models/auditLog.ts` | Fed by the command registry |

## Tier 3: observability

| # | Pattern | Source |
|---|---|---|
| 31 | `instrumentation.ts`: env at boot, report-only process guards, `onRequestError` | `cps/src/instrumentation.ts` |
| 32 | pino logger with layered redaction that cannot throw | `cps/src/lib/observability/logger.ts`, `redact.ts` |
| 33 | Request id from `x-request-id`/`cf-ray`, safe charset | `cps/src/lib/observability/request-id.ts` |
| 34 | One error sink: `reportError` server side, `/api/client-error` (capped, validated, rate-limited) for the browser | `cps/src/lib/observability/report-error.ts`, `send-client-error.ts` |
| 35 | Web vitals queue (batched by path) and `/api/vitals` | `cps/src/lib/observability/vitals-queue.ts` |
| 36 | `/api/health` and Prometheus-style metrics | `cps/src/app/api/health/route.ts`, `trade/apps/api/src/lib/metrics.ts` |

## Tier 4: security, deploy, PWA

| # | Pattern | Source |
|---|---|---|
| 37 | One security-headers + CSP source used by `next.config` and the proxy's own responses | `anpr/src/constants/security-headers.ts` + `cps/src/lib/security/csp.mjs` |
| 38 | `proxy.ts`: public-path list with reasons, permission check per route | `cps/src/proxy.ts`, `anpr/src/proxy.ts` |
| 39 | Dockerfile: bun build, node standalone runtime, non-root, HEALTHCHECK; Coolify-ready compose with env documented | `cps/Dockerfile`, `trade/apps/api/Dockerfile`, `egc/docker-compose.yml` |
| 40 | PWA: manifest, service worker stamped per build, register in production only, `/offline` route | `nk/pwa/` + `anpr/src/components/pwa/` |
| 41 | `THREAT-MODEL.md` in governance | `anpr/THREAT-MODEL.md` |

## Tier 5: testing

| # | Pattern | Source |
|---|---|---|
| 42 | Vitest projects (unit, components, integration), `server-only` alias, TZ pinned to catch date bugs | `tny/vitest.config.ts` |
| 43 | In-memory Mongo via globalSetup with per-test truncation; PGlite with real migrations; network disabled in tests | `nk/testing/mongo.ts`, `trade/apps/api/test/setup.ts` |
| 44 | Dependency injection seam (clock, fetch, kv) so tests need no mocks | `trade/apps/api/src/deps.ts` |

## Not in the base

- i18n (Dokimasia, next-kit): only when a dashboard needs more than one language. Worth a later optional skill.
- Job queue and ledger (trade): feature-level.
- Osu-specific auth, budgets and identity split.
