# Cloudflare target design

Approved by David 2026-12-17 ("a probably", "this sounds decent so far", "reads ok, approved"). D1 reads inside a transaction see pre-transaction state: accepted.

## Intent

David uses Cloudflare a lot, likes it, and wants dashboards that cost less to run. Generated apps should be able to lean fully on Cloudflare (Workers, D1, KV, R2, Analytics Engine, Workers AI) while Coolify plus Docker stays a choice. Flexibility matters: either target, picked when the app is generated.

## Goals

- A second scaffold choice, `target: coolify | cloudflare`, next to the database choice.
- A third database variant, `d1`, behind the existing `Db`/`Repo` interface and the shared contract tests.
- Cloudflare implementations behind the seams the base already has: Kv, metrics, logger, plus two new seams, storage and AI.
- Analytics Engine as the metrics sink on Cloudflare, with an admin page that charts it.
- Deploy with `wrangler`; the skill names the wrangler commands and points at the Cloudflare MCP to inspect what is deployed.

## Non-goals

- Durable Objects (exact rate limits), Queues, Cron Triggers, Turnstile, Email.
- Migrating an existing app from one target to the other.
- Upload UI or AI features. Helpers, tests and one example route only.

## Anti-goals

- Cloudflare code or dependencies in a coolify app, or Docker files in a cloudflare app.
- Secrets in `wrangler.jsonc`. Secrets go through `wrangler secret put`; `.dev.vars` is git-ignored.
- A Worker that crashes because a Node-only module loaded (pino transports, `process.on`, `node:fs`).

## Approaches

- **Target as a scaffold-time choice (picked by David).** Each seam gets a per-target file; the app carries only its target's code and dependencies. Reuses the Tier 5 deps seams.
- Cloudflare first with Docker on self-hosted `workerd`. Rejected: loses real Node and the Mongo variant, against "flexibility".
- Both targets in every app, switched by env at runtime. Rejected: doubles deps and dead code, against minimal deps.

## Shape

Valid combinations:

| database | coolify | cloudflare |
|---|---|---|
| mongo | yes | no (driver unreliable on Workers) |
| postgres | yes | yes, through Hyperdrive |
| d1 | no | yes |

Template layout: `templates/target/{coolify,cloudflare}` holds per-target files, rendered after the stack and data layers. The Dockerfile, compose files and Prometheus route move from their current homes into `target/coolify`.

| Seam | coolify | cloudflare |
|---|---|---|
| Deploy | Dockerfile, compose | `@opennextjs/cloudflare`, `wrangler.jsonc`, `open-next.config.ts`, `bun run deploy` (`opennextjs-cloudflare build && opennextjs-cloudflare deploy`) |
| Bindings | env vars | `wrangler types` generates `CloudflareEnv`; `src/lib/cloudflare/env.ts` reads bindings with `getCloudflareContext()` |
| Kv | existing database-backed store | `src/lib/kv` Workers KV adapter (`KV` binding); TTL floor 60 s, eventual consistency documented |
| Logger | pino to stdout | console JSON logger with the same `redactObject` and `scrubSecrets`; Workers Logs (`observability.enabled`) collects it |
| Metrics | Prometheus text at `/api/metrics` | Analytics Engine (`METRICS` dataset binding); `recordRequest`, `recordError`, vitals write one data point each |
| Storage (new) | local disk under `STORAGE_DIR` | R2 (`BUCKET` binding) |
| AI (new) | absent | Workers AI (`AI` binding) |
| Process guards | `process.on` in `instrumentation.ts` | none; `onRequestError` only |

New pieces:

- **D1 adapter** (`templates/data/d1`): one table per collection, `(id text primary key, doc text not null)` with `doc` as JSON; filters with `json_extract`, declared indexes as expression indexes (unique ones partial on `json_type in ('text','integer','real','true','false')`, matching the Postgres and Mongo null rules). D1 has no interactive transactions: `transaction(work)` collects the writes `work` makes and runs them as one `db.batch()`; reads inside see pre-transaction state. The contract test for "CONFLICT rolls the whole transaction back" holds because a failed batch rolls back. better-auth uses its D1 support (Kysely D1 dialect). Schema and auth tables come from SQL files in `migrations/`, applied with `wrangler d1 migrations apply`. Tests run the shared contract on Miniflare's D1, through `wrangler`'s `getPlatformProxy()`, in the integration project.
- **Storage** `src/lib/storage.ts`: `Storage { put(key, body, { contentType }), get(key), remove(key), list(prefix, after?) }`, keys validated (no `..`, no leading `/`, ≤ 512 bytes). No signed URLs in this phase: downloads go through an authenticated route.
- **AI** `src/lib/ai.ts`: `runText(prompt, opts, deps)` over the `AI` binding, model ids in `constants/ai.ts`, permission `ai:use` (admin and user roles), prompt ≤ 8 KiB, rate-limited through `defineRoute`. Example route `POST /api/ai/summarize`.
- **Analytics read side** `src/lib/analytics/query.ts`: `queryAnalytics(sql, deps)` calls the Analytics Engine SQL API with `CF_ACCOUNT_ID` and a `CF_ANALYTICS_TOKEN` secret (read-only token, Account Analytics Read). Only fixed, parameter-free queries built in code; no user SQL. Admin page `/admin/metrics` (permission `metrics:read`) shows requests per minute, error rate and p95 latency for the last 24 h, as server-rendered charts.
- **Env**: on cloudflare, `env.ts` reads plain vars from `process.env` (OpenNext populates it) and bindings only through `src/lib/cloudflare/env.ts`. `DATABASE_URL` is not required on d1.

Scaffold: SKILL.md step 1 asks two questions, database then target, and refuses invalid pairs. The `db-driver-isolation` rule gains D1; a new `cloudflare-isolation` rule fails any file outside `src/lib/cloudflare/`, `src/lib/kv`, `src/lib/storage.ts`, `src/lib/ai.ts`, the metrics sink and the D1 adapter that imports `@opennextjs/cloudflare` or `cloudflare:*`.

Dependencies (cloudflare target only): `@opennextjs/cloudflare`, `wrangler` (dev). Nothing else new; Analytics Engine SQL is a `fetch`.

## Calls made (Claude's)

- Exact rate limits wait for Durable Objects. KV limits can overshoot under bursts across locations. Cost if wrong: a later DO-backed Kv.
- `/api/metrics` (Prometheus) is coolify-only; on cloudflare per-isolate counters are meaningless.
- No R2 signed URLs yet; S3-style presigning needs R2 API keys, a secret we would rather not add by default.
- D1 tests use Miniflare (`getPlatformProxy`) so they run the real D1 engine, not a lookalike.
- Postgres on cloudflare uses Hyperdrive with the existing `pg` adapter (`nodejs_compat`). Cost if wrong: swap to `postgres.js` if `pg` misbehaves on Workers.
- `instrumentation.ts` keeps one file; the Node guards run only when `NEXT_RUNTIME === "nodejs"` and `process.on` exists, which is false on Workers.

## Left to the builder

Chart markup on `/admin/metrics`, exact wrangler compatibility date, data point field order in Analytics Engine (documented in the sink), log message wording.

## Verification

Generated apps: `d1+cloudflare`, `postgres+cloudflare`, `postgres+coolify`, `mongo+coolify`. Each: lint, typecheck, tests with coverage, build (`opennextjs-cloudflare build` on cloudflare). `wrangler dev` smoke test of `/api/health`, sign-in and `/admin/metrics` on d1. Real deploy to David's account only when he says so.

## Review (2026-12-17)

Built as planned with these changes: better-auth tables on D1 come from `migrateAuth` at first use (better-auth takes the D1 binding directly), not a hand-written SQL migration; Cloudflare apps run with `cacheComponents` off (with it on, every page render hung under `wrangler dev`); the stack keeps only the `Logger`, `Metrics`, `Kv` and `Storage` types, each target ships its own implementation.

Fixed after review, each with a test that failed first: Postgres through Hyperdrive builds its pool and auth per request (a Worker ties sockets to the request that opened them), schema and auth migration still run once; D1 updates patch fields in SQL with `json_set`, so concurrent updates and several updates in one transaction keep each other's fields; the Analytics Engine dataset name is rendered from `{{name_snake}}` in both `wrangler.jsonc` and the code; a KV write refused under a burst no longer throws (the limiter would fail open). Also: Biome ignores `.open-next` and `.wrangler`.

Deferred minors:
- D1 unique indexes treat `true` and `1` as equal.
- Disk storage: a key ending in `.content-type` clashes with another key's sidecar; a key that is both a file and a folder gives a raw 500; symlinks placed in `STORAGE_DIR` by an operator are followed.
- `getAuth` built outside a request on Cloudflare keeps a memory Kv for the isolate's life.
- A non-numeric Analytics Engine value becomes `NaN` (the chart draws it as 0).
- A missing AI binding answers 500 INTERNAL, not 503.
- THREAT-MODEL N4 still says inbound `x-request-id` is always trusted; Tier 5 made that opt-in (`TRUST_REQUEST_ID`).

