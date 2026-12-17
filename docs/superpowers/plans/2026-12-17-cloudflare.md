# Cloudflare Target Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `target: coolify | cloudflare` scaffold choice, a `d1` database variant, and Cloudflare implementations of Kv, logger, metrics, storage and AI, with an Analytics Engine chart page.

**Architecture:** Per-target files live in `templates/target/{coolify,cloudflare}` and render after `stack` and `data`, overwriting the stack's default where a seam differs. Shared code depends only on types (`Logger`, `Metrics`, `Kv`, `Storage`); each target supplies the implementation. Bindings are read in one place, `src/lib/cloudflare/env.ts`.

**Tech Stack:** Next.js 16, `@opennextjs/cloudflare`, `wrangler`, D1, Workers KV, R2, Analytics Engine, Workers AI, better-auth (Kysely D1), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-cloudflare-design.md`

## Global Constraints

- Arrow functions only; house header block and JSDoc on every file; tests in `tests/` mirroring `src/`.
- New deps, cloudflare target only: `@opennextjs/cloudflare`, `wrangler` (dev). Nothing else new.
- No Cloudflare code or deps in a coolify app; no Dockerfile in a cloudflare app.
- No secrets in `wrangler.jsonc`; `.dev.vars` git-ignored; `CF_ANALYTICS_TOKEN` via `wrangler secret put`.
- Valid pairs only: mongo+coolify, postgres+coolify, postgres+cloudflare, d1+cloudflare.
- D1 transactions: writes go out as one `db.batch()`; reads inside see pre-transaction state (approved by David).
- Analytics Engine queries are fixed strings built in code; no user SQL.
- Tests: no network (`fetch` stubbed or injected), deps argument for outside calls.
- Scratch apps: `$S/e2e-{pg,mongo,d1,pgcf}` with `sync.sh` extended to take a target.

## Review Focus

- Code that imports `pino` or `process.on` reached from a cloudflare route: build or `wrangler dev` crash. Arch test forbids `pino` imports outside `target/coolify` files (Task 9).
- A storage key `a/../b`, `/a`, 513 bytes or with `\0`: refused with VALIDATION before reaching R2 or disk (Task 6 tests).
- A D1 `where` with `$gt`, a dotted key or an object value: refused by `cleanWhere` exactly like the other adapters (shared contract, Task 5).
- Analytics SQL API returns 4xx/5xx or non-JSON: `/admin/metrics` renders an "unavailable" state, the error reported at `warn`, never a 500 page (Task 8 test).
- KV `incrBy` with `ttlSeconds` < 60: clamped to 60, not a KV error (Task 3 test).

---

### Task 1: Target layout and scaffold choice

**Files:** Create `templates/target/coolify/` and `templates/target/cloudflare/` (`.gitkeep` until filled). Move `templates/stack/Dockerfile`, `templates/stack/.dockerignore` into `target/coolify/`; move `templates/data/common/src/app/api/metrics/route.ts` and its test into `target/coolify/`. Modify `skills/dashboard-stack/SKILL.md` step 1 and add step 6b; `scratchpad/sync.sh`. Plugin test `tests/templates.test.ts` (create or extend the existing plugin test of templates).

**Produces:** render order `stack` → `data/common` → `data/<db>` → `target/<target>`; later layers overwrite earlier files (render with overwrite, not `--ignore-existing`, for the target pass).

- [ ] Test: plugin test asserts `templates/target/coolify/Dockerfile` exists, `templates/stack/Dockerfile` does not, and no file under `templates/target/cloudflare` or `templates/data/d1` contains `pino`, `Dockerfile` or `process.on(`.
- [ ] Run `bun run check` in the plugin; expect FAIL. Do the moves; run; expect PASS.
- [ ] SKILL.md step 1 asks database (`mongo | postgres | d1`) then target (`coolify | cloudflare`) and stops on an invalid pair with the table from the spec. Ruling to record: `compose.yaml` stays in `data/mongo` and `data/postgres` (local dev database, needed by postgres+cloudflare too); only the Dockerfile is Docker deploy.
- [ ] Commit `feat(target): split coolify target out of stack and data`.

### Task 2: Seam types and coolify implementations

**Files:** Create `templates/stack/src/lib/observability/types.ts`; modify `logger.ts`, `metrics.ts`, `report-error.ts`, `templates/data/common/src/lib/http/define-route.ts`, `action.ts`, and any file typed with `pino.Logger`. Move `logger.ts`, `metrics.ts` (Prometheus) and their tests into `target/coolify/`; the stack keeps `memoryMetrics` for dev and tests.

**Produces:**
- `type Logger = { trace|debug|info|warn|error|fatal: (obj: object | string, msg?: string) => void; child: (bindings: Record<string, unknown>) => Logger }`.
- `type Metrics = { recordRequest(route: string, method: string, status: number, seconds: number): void; recordError(level: ReportLevel): void; recordVitals?(pathname: string, count: number): void }`.
- Shared code imports only these types plus `logger` and `metrics` from `@/lib/observability/{logger,metrics}`; each target provides those two files.

- [ ] Run the existing logger, metrics, define-route and action tests in `$S/e2e-pg` after sync; all PASS with the types swapped in (refactor, no behaviour change).
- [ ] Commit `refactor(observability): Logger and Metrics types; pino and Prometheus move to the coolify target`.

### Task 3: Cloudflare bindings, deploy config, logger, Kv

**Files (all under `templates/target/cloudflare/`):** `wrangler.jsonc`, `open-next.config.ts`, `.dev.vars.example`, `src/lib/cloudflare/env.ts`, `src/lib/observability/logger.ts`, `src/lib/kv.ts` (override), `src/lib/observability/metrics.ts`; tests mirror. Gitignore line for `.dev.vars` and `.open-next/`. `package.json` scripts merged by the skill: `"preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview"`, `"deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy"`, `"cf-typegen": "wrangler types --env-interface CloudflareEnv"`.

**Produces:**
- `wrangler.jsonc`: `main: ".open-next/worker.js"`, `compatibility_flags: ["nodejs_compat"]`, `observability: { enabled: true }`, bindings `KV` (kv_namespaces), `BUCKET` (r2_buckets), `METRICS` (analytics_engine_datasets, dataset `{{name}}_metrics`), `AI` (ai), and on d1 `DB` (d1_databases, `migrations_dir: "migrations"`); on postgres `HYPERDRIVE`.
- `bindings(): CloudflareEnv` (wraps `getCloudflareContext().env`).
- `consoleLogger(bindings = {}, sink = console.log): Logger`: one JSON line `{ level, time, msg, ...redactObject(obj) }`, message through `scrubSecrets`; level threshold from `LOG_LEVEL`.
- `kvFromBinding(ns: KVNamespace): Kv`; `take` is get-then-delete (documented as not atomic); `incrBy` is get-add-put with `expirationTtl: max(ttl, 60)`.
- `analyticsMetrics(ds: AnalyticsEngineDataset): Metrics`: `writeDataPoint({ indexes: [route], blobs: ["request", route, method, statusClass], doubles: [seconds, status] })`; errors `{ blobs: ["error", level], doubles: [1] }`; vitals `{ blobs: ["vitals", pathname], doubles: [count] }`; a throwing `writeDataPoint` is swallowed.

- [ ] Tests (fakes for `KVNamespace` and dataset): logger censors `authorization` and `token=abc` in msg; `child` merges bindings; `incrBy(k, 1, 10)` calls put with `expirationTtl: 60`; `incrBy` twice returns 2; `recordRequest("x","GET",201,0.2)` writes `blobs ["request","x","GET","2xx"]`, `doubles [0.2,201]`; throwing dataset does not throw.
- [ ] Fail, implement, pass. Commit `feat(cloudflare): bindings, wrangler config, console logger, KV and Analytics Engine sinks`.

### Task 4: Instrumentation on Workers

**Files:** Modify `templates/stack/src/instrumentation.ts` and test.

- [ ] Test: `register()` with `NEXT_RUNTIME="nodejs"` and `process.on` undefined adds no listeners and does not throw.
- [ ] Guard with `typeof process.on === "function"`. Pass. Commit `fix(instrumentation): no process guards where process.on is missing`.

### Task 5: D1 variant

**Files:** Create `templates/data/d1/src/lib/db/adapter.ts`, `templates/data/d1/migrations/0001_init.sql` (auth tables from better-auth's SQLite schema plus `audit_log`), `templates/data/d1/tests/_helpers/test-db.ts`, `templates/data/d1/tests/lib/db/adapter.db.test.ts`. Modify `templates/stack/src/lib/env.ts` (`DATABASE_URL` optional; adapters that need it assert it), `templates/data/common/src/lib/db/index.ts` if `connectDb` signature needs the binding.

**Produces:** `connectDb(d1: D1Database, collections, onError): Promise<Db>`; `authDatabase(d1): BetterAuthOptions["database"]` (`{ db: new Kysely({ dialect: new D1Dialect... }) }` per better-auth's D1 docs; use whatever better-auth ships, no new dep); `migrateAuth` no-op (migrations are SQL files). Tables `(id text primary key, doc text not null)`; `ensureSchema` creates tables and indexes with `create ... if not exists` at connect. Unique indexes partial on `json_type(doc, '$.f') in ('text','integer','real','true','false')`. Ids compared with `collate binary`. `transaction(work)`: a recording `Db` whose repos read through to D1 and queue writes; on return run `d1.batch(queued)`; UNIQUE failure in the batch → `AppError("CONFLICT")`; nested `transaction` reuses the queue.
- Test helper: `getPlatformProxy({ configPath })` from `wrangler` with a test `wrangler.jsonc` naming a local D1; one per file, disposed in `afterAll`.

- [ ] Test: the shared `db-contract.ts` against D1, plus `transaction` reads see pre-transaction state (pinned by a test, as approved).
- [ ] Fail, implement, pass. Run the arch suite: `db-driver-isolation` updated to treat D1 types and `kysely` as drivers (adapter only).
- [ ] Commit `feat(data): d1 variant`.

### Task 6: Storage seam

**Files:** `templates/stack/src/lib/storage/types.ts` (type + `assertKey`), `templates/target/coolify/src/lib/storage.ts` (`diskStorage(dir = env.STORAGE_DIR)`), `templates/target/cloudflare/src/lib/storage.ts` (`r2Storage(bucket)`); tests mirror. `STORAGE_DIR` default `./storage` in coolify env.

**Produces:** `type Storage = { put(key, body: ArrayBuffer | ReadableStream | string, opts?: { contentType?: string }): Promise<void>; get(key): Promise<{ body: ReadableStream; contentType?: string } | null>; remove(key): Promise<void>; list(prefix: string, after?: string): Promise<{ keys: string[]; next: string | null }> }`; `assertKey(key): string` throws `AppError("VALIDATION")`; `storage` default export per target.

- [ ] Tests: `assertKey` refuses `a/../b`, `/a`, `""`, 513-byte key, `a\0b`, accepts `u/1/a.png`; disk storage round-trip in a temp dir; r2 against a fake bucket maps `list` cursor.
- [ ] Fail, implement, pass. Commit `feat(storage): Storage seam on disk and R2`.

### Task 7: Workers AI

**Files (cloudflare target):** `src/constants/ai.ts` (`TEXT_MODEL = "@cf/meta/llama-3.1-8b-instruct"`, `MAX_PROMPT_BYTES = 8192`), `src/lib/ai.ts`, `src/app/api/ai/summarize/route.ts`; permission `ai: ["use"]` added in `templates/data/common/src/lib/auth/permissions.ts` for admin and user (harmless on coolify; no route uses it there). Tests mirror.

**Produces:** `runText(prompt: string, opts: { system?: string; maxTokens?: number } = {}, deps = { ai: () => bindings().AI }): Promise<string>`; `createSummarizeRoute(deps)` via `defineRoute` with `name: "ai.summarize"`, `permission: "ai:use"`, 10/min per actor, body `{ text: string 1..8192 bytes }`, returns `{ summary }`.

- [ ] Tests: 8193-byte prompt → VALIDATION; fake AI returns `{ response: "x" }` → `"x"`; route without permission 403; route OK 200.
- [ ] Fail, implement, pass. Commit `feat(cloudflare): Workers AI helper and summarize route`.

### Task 8: Analytics query and /admin/metrics

**Files (cloudflare target):** `src/lib/analytics/query.ts`, `src/app/(app)/admin/metrics/page.tsx`, `src/components/admin/metrics-chart.tsx` (server-rendered SVG, no chart dep); env `CF_ACCOUNT_ID`, `CF_ANALYTICS_TOKEN`. Tests mirror.

**Produces:** `queryAnalytics<T>(sql: string, deps = { fetch, accountId, token }): Promise<T[]>` POSTing to `https://api.cloudflare.com/client/v4/accounts/{id}/analytics_engine/sql`, `FORMAT JSON`, throws `AppError("UNAVAILABLE")` on non-2xx or bad JSON; `requestSeries(deps)`, `errorRate(deps)`, `latencyP95(deps)` with fixed SQL over the last 24 h (`quantileWeighted(0.95, double1, _sample_interval)`, counts weighted by `_sample_interval`). Page needs `metrics:read` (`requirePageUser` + `can`); on `UNAVAILABLE` it renders "Metrics are unavailable right now." and reports at `warn`.

- [ ] Tests: fetch stub gets the right URL, bearer header and body; 500 → UNAVAILABLE; non-JSON → UNAVAILABLE; SQL strings contain the dataset name `{{name}}_metrics` and no interpolated input.
- [ ] Fail, implement, pass. Commit `feat(cloudflare): Analytics Engine queries and metrics page`.

### Task 9: Architecture rules

**Files:** `templates/stack/tests/architecture/rules/` (new `cloudflare.ts`), `config.ts`.

- [ ] Tests: rule `cloudflare-isolation` fails a fixture importing `@opennextjs/cloudflare` from `src/app/page.tsx`, passes it from `src/lib/cloudflare/env.ts`; rule `no-node-only-on-workers` fails `import pino` anywhere when `wrangler.jsonc` exists.
- [ ] Fail, implement, pass. Commit `feat(architecture): cloudflare isolation rules`.

### Task 10: Docs and gate

**Files:** `skills/dashboard-stack/SKILL.md` (target step: render, `bun add -d wrangler @opennextjs/cloudflare`, `bun run cf-typegen`, `wrangler d1 create`, `wrangler kv namespace create`, `wrangler r2 bucket create`, `wrangler secret put CF_ANALYTICS_TOKEN`, Cloudflare MCP to inspect deploys), `governance/THREAT-MODEL.md` (KV limits can overshoot; analytics token is read-only), `references/dependencies.md`, `CHANGELOG.md`, spec Review section.

- [ ] Sync four scratch apps (`pg/coolify`, `mongo/coolify`, `pg/cloudflare`, `d1/cloudflare`). Each: lint, typecheck, tests with coverage, build (`opennextjs-cloudflare build` on cloudflare). `wrangler dev` on d1: `/api/health` 200, sign-in works, `/admin/metrics` renders the unavailable state with no token. Plugin `bun run check`.
- [ ] Commit `docs: cloudflare target in the stack skill`. No deploy to David's account.
