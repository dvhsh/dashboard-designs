# Tier 3: observability design

Approved by David 2026-12-17. Harvest items 31-36 of `2026-12-16-base-harvest.md`, ported from `cps-sh/dash/src/lib/observability` and rewritten to house style (arrow functions only, JSDoc and file header on every file, tests in `tests/`).

## Intent

Every generated dashboard ships knowing what it is doing: one structured log stream with secrets removed, one place errors go, request ids that tie a log line to a response, browser crashes and web vitals reported back, and probes a container host and Prometheus can read. Nothing leaves the process: stdout is the sink (Coolify collects it). No third-party telemetry service.

## Goals

- pino logger, pretty in development via `pino-pretty`, JSON lines elsewhere.
- Redaction that cannot throw, at any depth, plus a string scrubber for credentials inside messages.
- Request id on every `defineRoute` and `action` call, echoed in `x-request-id`.
- `reportError(level, err, context?)`: the one server error sink. Logs; never throws.
- `POST /api/client-error` and `POST /api/vitals` for the browser, both capped, validated and rate-limited.
- `GET /api/health` (liveness), `GET /api/ready` (database and Kv), `GET /api/metrics` (Prometheus text, API key with `metrics:read`).
- `instrumentation.ts`: env parsed at boot, report-only process guards, `onRequestError`.
- The existing "wire this to the logger" hooks (index builds, rate-limit store failures) report through `reportError` by default.

## Non-goals

- Forwarding to an external service (meridian, Sentry). An app adds that inside `reportError`.
- Persisting vitals or errors in the database. Logs only.
- Cross-process metrics. Counters are per process; scrape each instance.
- cps's analytics, funnels, event taxonomy and audit-log reporter.

## Anti-goals

- A reporter that can crash the request or the process it reports on.
- Secrets, cookies, API keys or emails in a log line.
- `process.exit` from a guard (one bad promise becomes a crash loop).

## Approaches

- **pino + pino-pretty (picked by David).** Known and trusted; `pino` was already on the approved list. `pino-pretty` is a dev dependency, loaded only when `NODE_ENV === "development"`.
- In-house JSON logger (~80 lines). Rejected: David prefers pino here.

## Shape

Stack tier (`templates/stack`), no auth needed:

| File | Role |
|---|---|
| `src/constants/observability.ts` | `REDACT_CENSOR`, `REDACT_PATHS`, `REDACT_KEYS`, `SECRET_FIELD_NAMES`, `SECRET_PARAM_EXTRAS` |
| `src/utils/scrub-secrets.ts` | `scrubSecrets(text)`, `stripQuery(path)` |
| `src/lib/observability/redact.ts` | `isSensitiveKey`, `redactObject` (never throws, cycles, depth 12) |
| `src/lib/observability/logger.ts` | `buildLoggerOptions()`, `logger` |
| `src/lib/observability/request-id.ts` | `requestIdFrom(headers)`, `newRequestId()` |
| `src/lib/observability/report-error.ts` | `reportError(level, err, context?)` |
| `src/lib/observability/metrics.ts` | `createMetrics()`, `metrics`, `recordRequest`, `renderPrometheus` |
| `src/lib/observability/client.ts` | `sendClientError(report)`, `createVitalsQueue(send)` (browser) |
| `src/lib/observability/schemas.ts` | `clientErrorSchema`, `vitalsSchema` (shared by browser and routes) |
| `src/components/shared/web-vitals-reporter.tsx` | Client component: `web-vitals` into the queue, flushed with `sendBeacon` on `visibilitychange`/`pagehide` |
| `src/instrumentation.ts` | `register`, `onRequestError` |
| `src/app/api/health/route.ts` | Liveness: `{ ok: true }`, no upstream calls |
| `src/app/global-error.tsx` | Sends the crash through `sendClientError` once |

Data tier (`templates/data/common`), needs `defineRoute` and auth:

| File | Role |
|---|---|
| `src/app/api/client-error/route.ts` | `public`, 20/min per IP, 16 KiB, logs at `warn` with `source: "browser"` |
| `src/app/api/vitals/route.ts` | `public`, 60/min per IP, 16 KiB, one info line per batch, 204 |
| `src/app/api/ready/route.ts` | `public`, pings db and Kv, 200 or 503 with which failed |
| `src/app/api/metrics/route.ts` | `key` + `metrics:read`, `text/plain; version=0.0.4` |
| `define-route.ts`, `action.ts` | request id, child logger in context, `recordRequest`, 5xx through `reportError` |

## Calls made (Claude's)

- `/api/health` stays dependency-free like cps (a slow DB must not get the container killed); the DB and Kv checks moved to `/api/ready`. Cost if wrong: one extra route.
- Request id: an accepted inbound id (`x-request-id`, then `cf-ray`, `^[A-Za-z0-9._:-]{1,128}$`) is reused; otherwise `crypto.randomUUID()`. cps never generated one; we do so every response carries one.
- `/api/client-error` is public (crashes on the sign-in page matter) and logs at `warn`: browser text is untrusted, so it is never `error`. A signed-in caller's id is not looked up (public routes skip the actor).
- Metrics: request counter by `route`, `method`, `status` class; latency histogram with buckets 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10 s; error counter by level. `route` is the handler's declared name passed to `defineRoute` (option `name`), never the raw path, so ids cannot blow up cardinality. Unnamed routes count as `unnamed`.
- `metrics:read` joins the statement; only `admin` has it, so a key for Prometheus is created by an admin with that permission.
- pino `redact.paths` plus a `formatters.log` deep walk plus a `logMethod` hook that scrubs strings, as in cps.

## Left to the builder

Exact wording of log messages; test fixture shapes.

## Review (2026-12-17)

Fixed, each with a test that failed first: `onRequestError` uses the Edge-safe block shape; `redirect()`/`notFound()` are rethrown with `unstable_rethrow` in `defineRoute` and `action` instead of reported as crashes; the vitals queue no longer needs `Map.groupBy` (Safari 17.4+); browser crash reports log through the request logger, so they no longer feed `errors_total`.

Deferred minors:
- Inbound `x-request-id`/`cf-ray` are trusted from any caller; a caller can reuse another request's id. Fix: trust only behind a proxy flag.
- `scrubSecrets` has no email pattern and misses `password=x` mid-line (stack traces); browser text can carry emails.
- `/api/ready` writes a warn line per failing probe per request (120/min per IP) and names db/kv in the 503 body.
- `recordRequest` runs outside the `defineRoute` catch; an injected metrics sink that throws escapes as a raw 500.
