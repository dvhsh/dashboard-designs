# Background jobs: design

Date: 2026-12-17 · Branch: `feat/dashboard-jobs` · Tier: data · Goal: `docs/superpowers/goal.md` phase 8

## Intent

Some work should not run inside a request: sending mail in bulk, building a large export, calling a slow service. A request should hand the work off and answer straight away, and the work should run soon, survive a crash, retry when it fails, and never run twice at once. It must work the same on Node (Coolify) and on Workers (Cloudflare), with no new service and nothing paid.

## Goals

- **`enqueue(kind, payload, { db, runAt?, key? })`** stores a job. `key` makes an enqueue idempotent: a pending job with the same key is not added twice.
- **`JOB_HANDLERS`** is a registry from kind to `(payload, ctx) => Promise<Json | void>`.
- **`runJobs({ db, handlers, now, limit })`:**
  - claims due jobs with a lease, the same pattern as webhooks
  - runs each one, storing the result or the error
  - retries with backoff (1 minute, 5 minutes, 30 minutes, 2 hours), then gives up as failed
  - fails an unknown kind at once
  - never lets one job stop the others
- **The cron route `POST /api/cron/jobs`** (bearer `CRON_SECRET`, failures throttled) runs a batch of 20.
- **Housekeeping:** finished jobs older than 7 days are removed by the run.
- **First real use:** the test notification's email goes through a `notification.email` job, so the action answers without waiting for the mail provider.

## Non-goals

- Cloudflare Queues or a Node worker process. The table plus cron works on both targets. The skill says when to move to Queues.
- Priorities, a dashboard of jobs, cron-style recurring jobs. A job can enqueue its next run.

## Anti-goals

- **A job run twice at the same time** (two cron runs). Leases prevent it, and handlers must still be idempotent, because delivery is at least once.
- **A poison job retried forever.**
- **Job payloads with secrets.** Payloads are stored in plain text, so pass ids, not tokens.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Jobs table, leased claims, cron route | The same on every target and every database, with no new service, and testable with the memory db. Latency is the cron period (1 minute). |
| B | Cloudflare Queues on Workers, BullMQ on Node | Faster and more scalable, but two implementations, and Redis for BullMQ. |
| C | Inngest or Trigger.dev | External and paid past a tier. |

## Design

- **Collection `jobs`** (system, not workspace): `{ id, kind, payload, key: string | null, status: "pending" | "done" | "failed", attempts, runAt, lease: string | null, lastError: string | null, result: Json, createdAt, finishedAt: string | null }`. Indexes: `[status, runAt]` and `[key]`.
- **`src/lib/jobs/`:**
  - `enqueue.ts`
  - `run.ts` (`runJobs`, `JOB_RETRY_AFTER_MS`, `JOB_LEASE_MS` = 2 minutes)
  - `handlers.ts` (`JOB_HANDLERS`, `JobContext` = `{ db, now }`)
- **`notification.email` handler:** its payload is `{ notificationId, to, locale, url }`. It loads the notification, renders `notificationMail` and sends it.
- **Cron:** `/api/cron/jobs`. The skill shows the Coolify scheduled task and the Cloudflare `scheduled` trigger, with the same minute as webhooks.

## Tests

- `enqueue.db.test.ts`: it stores a pending job, and the same key while one is pending adds nothing.
- `run.db.test.ts`:
  - Only due jobs run.
  - The result is stored, and a failure retries with backoff.
  - The fifth failure gives up, and an unknown kind fails.
  - One throwing job doesn't stop the rest.
  - Two overlapping runs run a job once.
  - Finished jobs older than 7 days are removed.
- `handlers.db.test.ts`: `notification.email` sends the mail for an existing notification and does nothing for a missing one.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- Critical: the lease claim was "write, then re-read", so two runs working from the same old view could both win and run a job twice. The `Repo` gains `updateIf(id, expect, patch)`, one guarded statement per adapter: `UPDATE … WHERE … RETURNING` on Postgres and D1, `findOneAndUpdate` with a filter on Mongo. Jobs (`claimJob`) and webhook deliveries (`claimDelivery`) now claim with it, and results are written only while the lease still holds. The repository contract pins it on all four apps (`db-contract.ts`, `run.db.test.ts` for both).
- A job that crashed its run was never counted, so it retried forever. Attempts are now counted at the claim, and a job past its retries fails as "gave up" (`run.db.test.ts`).
- Handlers had no time limit. They now get 60 s (below the 2-minute lease) and an `AbortSignal`. A timeout is a failed attempt (`run.db.test.ts`).
- Housekeeping scanned every finished job each minute. It now runs once an hour.
- With no cron while developing, the test notification never mailed. Outside production, the action now runs the queue at once. The skill covers local development.
- Minor, fixed:
  - The mail link host is `env.APP_URL`, no longer taken from the payload.
  - The payload's locale must be one the app serves.
  - `lastError` is capped at 500 characters, and final failures are reported.
  - Retry waits count from the time of failure.
  - A result that isn't JSON is stored as null.

Rulings on the rest:

- A run looks through at most 10,000 pending jobs. Past that, the skill says to move to Cloudflare Queues or a worker. `Where` has no range filter, and adding one to every adapter is more than this phase needs.
- Enqueue keys are best effort. Two enqueues racing with one key can both land, so handlers stay idempotent (JSDoc and skill).

No deferred minors.

