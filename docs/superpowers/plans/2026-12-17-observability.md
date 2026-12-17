# Tier 3 Observability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship logging, error reporting, request ids, browser crash and vitals ingest, health, readiness and metrics in the stack and data templates.

**Architecture:** Pure pieces (redaction, scrubber, request id, metrics registry, vitals queue) live in the stack tier with unit tests. The logger and `reportError` wrap them. Routes that need auth or `defineRoute` live in `data/common`. `defineRoute` and `action` gain request ids, child loggers and request metrics.

**Tech Stack:** Next.js 16, pino, pino-pretty (dev), web-vitals, zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-observability-design.md`

## Global Constraints

- Arrow functions only; the `arrow functions` architecture rule fails on `function`.
- Every file: house header block (`@file`, `@author {{owner}} (@{{github}})`, `@created {{created}}`, `@description`, `@whererun`) and JSDoc on exports.
- Tests in `tests/` mirroring `src/`; no colocated tests. 90% coverage floor on lib and utils.
- No `console.*` in `src/`.
- New deps only: `pino-pretty` (dev). `pino` and `web-vitals` are already approved.
- Verification apps: `scratchpad/e2e-pg` (variant `postgres`) and `scratchpad/e2e-mongo` (variant `mongo`), synced with `scratchpad/sync.sh` run from the scratchpad directory.

## Review Focus

- A circular, deeply nested or throwing-getter object passed to the logger: the line is written, never a throw.
- An `x-request-id` of 500 chars or with newlines: ignored, fresh id generated.
- A 17 KiB client-error body: 413, nothing logged.
- `/api/metrics` with a cookie session and no key: 401.
- `reportError` while pino itself throws (bad serializer): swallowed.

---

### Task 1: Redaction

**Files:** Create `templates/stack/src/constants/observability.ts`, `templates/stack/src/utils/scrub-secrets.ts`, `templates/stack/src/lib/observability/redact.ts`; tests `templates/stack/tests/utils/scrub-secrets.test.ts`, `templates/stack/tests/lib/observability/redact.test.ts`. Delete `templates/stack/src/constants/.gitkeep`.

**Produces:** `REDACT_CENSOR = "[Redacted]"`, `REDACT_PATHS`, `REDACT_KEYS`, `SECRET_FIELD_NAMES`, `SECRET_PARAM_EXTRAS` (values as cps `constants/observability/redact.ts`); `scrubSecrets(text: string): string`, `stripQuery(path: string): string`; `isSensitiveKey(key: string): boolean`, `redactObject<T>(value: T): T`.

- [ ] Tests: `Bearer abcdefgh1234` scrubbed, `"Basic auth failed"` kept, `{"password":"x"}` and `?token=x&a=1` scrubbed, `stripQuery("/a?b#c") === "/a"`; `redactObject` censors `apiKey`/`API-KEY`/`x_api_key` at depth 3, cycles become `"[Circular]"`, depth > 12 `"[Truncated]"`, a throwing getter yields `"[Redacted]"` without throwing, input not mutated, Error keeps name/message/stack/cause.
- [ ] Run, see fail. Port from cps as arrow functions. Run, see pass. Commit `feat(observability): redaction and secret scrubber`.

### Task 2: Logger, request id, reportError

**Files:** Create `templates/stack/src/lib/observability/{logger,request-id,report-error}.ts`; tests mirror. Modify `references/dependencies.md` (add `pino-pretty`, dev, "Readable logs in development"), `skills/dashboard-stack/SKILL.md` install line.

**Produces:** `buildLoggerOptions(level?: string): pino.LoggerOptions`; `logger: pino.Logger` (pino-pretty transport only when `NODE_ENV === "development"`); `requestIdFrom(headers: Headers | Record<string, string | string[] | undefined>): string | undefined`; `newRequestId(headers): string` (inbound or `crypto.randomUUID()`); `REQUEST_ID_HEADER = "x-request-id"`; `type ReportLevel = "warn" | "error" | "fatal"`; `reportError(level, err, context?, log = logger): void`.

- [ ] Tests (logger over a memory stream via `pino(buildLoggerOptions("trace"), stream)`): `{ headers: { authorization } }`, nested `email`, and `"token=abc"` in the message are censored; `err` keeps `type`. request-id: valid kept, `cf-ray` fallback, 129 chars or `\n` rejected, `newRequestId` returns uuid when none. reportError: writes level `error`/`warn`/`fatal`, never throws when `log.error` throws.
- [ ] Fail, implement, pass. Commit `feat(observability): logger, request id and reportError`.

### Task 3: Metrics

**Files:** Create `templates/stack/src/lib/observability/metrics.ts`; test mirror.

**Produces:** `LATENCY_BUCKETS = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]`; `createMetrics()` returning `{ recordRequest(route: string, method: string, status: number, seconds: number): void; recordError(level: ReportLevel): void; render(): string }`; `metrics` singleton on `globalThis.__metrics`.

- [ ] Tests: `render()` contains `# TYPE http_requests_total counter`, `http_requests_total{route="x",method="GET",status="2xx"} 2`, cumulative `http_request_duration_seconds_bucket{route="x",le="0.1"}` and `le="+Inf"`, `_sum`, `_count`, `errors_total{level="error"} 1`; label values with `"` and `\` escaped.
- [ ] Fail, implement, pass. `reportError` calls `metrics.recordError(level)`. Commit `feat(observability): prometheus metrics registry`.

### Task 4: Browser side

**Files:** Create `templates/stack/src/lib/observability/{schemas,client}.ts`, `templates/stack/src/components/shared/web-vitals-reporter.tsx`; modify `templates/stack/src/app/global-error.tsx`; tests `tests/lib/observability/{schemas,client}.test.ts`.

**Produces:** `clientErrorSchema` (`message` 1-2000, `digest?` ≤128, `pathname?` ≤1000); `vitalSchema` (`metric` enum LCP/INP/CLS/FCP/TTFB, `rating` enum, `value` finite ≥0, `navigationType` ≤32 default ""); `vitalsSchema` (`pathname` ≤1000, `vitals` 1-20); `sendClientError(report, fetcher = fetch): Promise<void>` (keepalive, never rejects); `createVitalsQueue(send: (body: string) => boolean, path = () => location.pathname)` with `push`/`flush` grouping by path in chunks of 20. Reporter: `onLCP/onINP/onCLS/onFCP/onTTFB` into the queue, flush with `navigator.sendBeacon("/api/vitals", blob)` on `visibilitychange` hidden and `pagehide`. Mounted by the skill in `layout.tsx`. global-error sends `{ message: error.message, digest, pathname }` once in `useEffect`.

- [ ] Tests: queue of 45 vitals on one path sends 3 bodies (20, 20, 5); two paths send separate bodies; second flush sends nothing; `sendClientError` resolves when fetch rejects; schemas reject 21 vitals and a 2001-char message.
- [ ] Fail, implement, pass. Add `web-vitals` install to the stack skill. Commit `feat(observability): client error sender and vitals queue`.

### Task 5: instrumentation and health

**Files:** Create `templates/stack/src/instrumentation.ts`, `templates/stack/src/app/api/health/route.ts`; test `tests/instrumentation.test.ts`.

**Produces:** `register()` imports env, logs start, on `NEXT_RUNTIME === "nodejs"` adds `uncaughtException` (fatal) and `unhandledRejection` (error) listeners reporting only; `onRequestError(err, request, context)` reports with `path: stripQuery(request.path)`, `method`, `requestId`, `routeType`. Health: `GET` → `{ ok: true }`, `Cache-Control: no-store`, `dynamic = "force-dynamic"`.

- [ ] Tests: `onRequestError` calls report with query stripped and no headers; `register` with `NEXT_RUNTIME=nodejs` adds one listener each and never calls `process.exit`.
- [ ] Fail, implement, pass. Commit `feat(observability): instrumentation and health probe`.

### Task 6: Wire defineRoute, action, metrics permission

**Files:** Modify `templates/data/common/src/lib/http/define-route.ts`, `src/lib/action.ts`, `src/lib/auth/permissions.ts`, `src/lib/db/index.ts`; tests in `templates/data/common/tests/lib/...`.

**Produces:** `RouteOptions.name?: string`; `RouteContext.requestId: string`, `RouteContext.log: pino.Logger`; `RouteDeps` gains `log: pino.Logger`, `metrics: Pick<Metrics, "recordRequest">`, `report: typeof reportError`. Every response carries `x-request-id`. Non-AppError throws are reported at `error` with `requestId` and `route`. `recordRequest(name ?? "unnamed", method, status, seconds)`. `action` reports non-AppError throws. Statement gains `metrics: ["read"]`, admin role only. `getDb` default `onError` and the limiter's `onError` report at `warn`.

- [ ] Tests: response has `x-request-id` (inbound kept, else uuid); handler throw → 500 and `report` called once with `requestId`; AppError not reported; `recordRequest` called with `("x","POST",201,…)`; `can(adminActor,"metrics:read")` true, user false; action's internal error reported.
- [ ] Fail, implement, pass. Commit `feat(observability): request ids, metrics and error reports in defineRoute and action`.

### Task 7: Data routes

**Files:** Create `templates/data/common/src/app/api/{client-error,vitals,ready,metrics}/route.ts`; tests under `templates/data/common/tests/app/api/`.

**Produces:** handlers per spec table; each route file exports a pure `create<Name>Route(deps)` used by tests plus `POST`/`GET` built with defaults.

- [ ] Tests: client-error valid → 200 and warn logged with `source:"browser"`; 2001-char message → 400; 17 KiB → 413. vitals valid → 204 and one info line; 21 vitals → 400. ready: both ok → 200 `{db:"ok",kv:"ok"}`; db ping throws → 503 `{db:"down"}`. metrics: no actor → 401; key without permission → 403; key with `metrics:read` → 200 `text/plain; version=0.0.4`.
- [ ] Fail, implement, pass. Commit `feat(observability): client-error, vitals, ready and metrics routes`.

### Task 8: Docs and gate

**Files:** `skills/dashboard-stack/SKILL.md` (mount `<WebVitalsReporter />` in layout, list observability files), `CHANGELOG.md`, `docs/superpowers/specs/2026-12-16-dashboard-framework-design.md` (drop Drizzle mentions).

- [ ] Sync both scratch apps, install `pino pino-pretty web-vitals`, run lint, typecheck, tests with coverage, `SKIP_ENV_VALIDATION=true bun run build`; plugin `bun run check`. Commit `docs: observability in the stack skill`.
