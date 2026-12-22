---
name: dashboard-jobs
description: Use when a dashboard-designs app has work that should not run inside a request - bulk mail, large exports, slow third-party calls, anything to retry later - or when reviewing background work for double runs, poison jobs or lost work. Works the same on Coolify (Node) and Cloudflare (Workers). Triggers on "background job", "queue", "worker", "async task", "retry later", "cron", "scheduled task", "bulk email", "long-running", "Cloudflare Queues", "BullMQ".
---

# Dashboard jobs

A request hands work off with `enqueue(kind, payload)` and answers at once. A cron run picks up due jobs within a minute, runs them, and retries failures with backoff. One implementation (a `jobs` table and a cron route) runs on both targets and every database.

## Use it

1. Write a handler in `src/lib/jobs/handlers.ts` and add it to `JOB_HANDLERS`: `(payload, { db, now }) => Promise<Json | void>`.
   - Handlers must be **idempotent**, because a job runs at least once.
   - Return a small result to store, or nothing.
2. Enqueue it: `await enqueue("report.build", { reportId }, { db, key: \`report:${reportId}\` })`.
   - `runAt` delays the job.
   - `key` makes the enqueue idempotent while a job with that key is pending.
   - Payloads are plain JSON stored as text: pass ids, never secrets. Anything else is refused.

`notification.email` is the worked example: the test notification's mail goes out from a job.

## Running

`POST /api/cron/jobs` runs up to 20 due jobs. Call it every minute with `Authorization: Bearer $CRON_SECRET`, next to the webhook cron:

- **Coolify:** a scheduled task running `curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" $APP_URL/api/cron/jobs`.
- **Cloudflare:** a cron trigger (`"crons": ["* * * * *"]`) whose `scheduled` handler fetches the route.

## Locally

Without a cron, run the queue by hand: `curl -X POST -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/jobs`. Outside production, the test notification runs it for you.

## Guarantees

- **One at a time.** Each job is claimed atomically (`Repo.updateIf`), so of two runs holding the same view only one wins. Each handler gets 60 s and an `AbortSignal` in its context, below the 2-minute lease. A run that loses its lease has its late outcome dropped.
- **Crashes count.** The attempt is counted at the claim, so a job that kills its run still runs out of retries.
- **Keys are best effort.** Two enqueues racing with one key can both land.
- **Retries.** Failures retry after 1 minute, 5 minutes, 30 minutes and 2 hours, then the job fails with its last error. An unknown kind fails at once. One failing job never stops the rest.
- **Housekeeping.** Finished jobs are kept 7 days, and are cleared by the run on the hour.

## When to outgrow it

Throughput is up to 20 jobs a minute per cron, and a run stops starting jobs after `RUN_BUDGET_MS` (25 s); the next run takes the rest. For more, or for sub-minute latency, move the hot kinds to Cloudflare Queues on Workers, or to a worker process on Node, and keep the same handlers.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
