# Performance review

Date: 2026-12-17 · Branch: `feat/dashboard-perf` · Goal phase 10

One Opus review of the whole codebase, read-only at `1bfd35e`, plus measurements. Then one fix pass. Each behavioural fix has a test, and the repository changes are pinned by the shared repository contract on all three databases.

## Measured (bench:speed, e2e-pg, median of runs, ms)

| Route | Before: LCP cold / click to content | After |
|---|---|---|
| /overview | 92 / 155 | 64 / 131 |
| /records | 76 / 96 | 72 / 93 |
| /help | 60 / 50 | 60 / 41 |

Before this pass, the speed bench did not finish at all: the workspace switcher's server-side session read on every dashboard page held the stream open.

## Fixed

- **The workspace switcher read the session and the workspace list on the server on every page, twice** (the shell renders the status slot for phone and desktop). It is now a client component fed by `GET /api/workspaces` after the page shows. The page shell no longer waits on the database, and the bench runs again (`list.db.test.ts`).
- **Each bell poll read up to 201 rows.** `unreadCount` is now one indexed read of at most 100 rows (`userId`, `readAt` null), and the bell shows 99+.
- **Mark all read made up to 200 updates.** It is now one `updateMany` statement. Named ids use `updateIf`, scoped to the caller.
- **`notify()` read the whole inbox on every call to trim it.** It now trims on about one notify in 20 (`trimEvery`).
- **The jobs and webhook crons scanned every pending row each minute.** `Repo.findMany` gains `atMost` (inclusive upper bounds) and `sortBy`, implemented in Postgres, D1 and Mongo and pinned by the contract, so both crons now run one indexed query for due rows, oldest first.
- **Cron runs could stack.** Each run stops starting work after 25 s (`budgetMs`), and the next run takes the rest (`run.db.test.ts` for both).
- **The session was read several times per request.** `requestActor` (React `cache`) now serves the layout checks and the page, and the settings page reads in parallel.
- **cmdk (the command palette) was in every route's first load.** It now loads after the page (`LazyCommandPalette`).
- **Bench fixes.** Session-reading routes (`/api/notifications/unread`, `/api/workspaces`) are blocked in the bench, like `/api/setup-steps`. A route with no nav link to click no longer crashes the speed bench.

## Rulings

- **The overview report form stays in the first load (reverted in the final review).** Loading it lazily coincided with flaky `bench:a11y` popover results. The cause turned out to be the bench scanning mid-fade (fixed there), but the lazy form also shifted the layout after load, for a form the overview shows by design. Cost: about 60-90 KB gz of React Aria on `/overview`.

- **Session cookie cache: not enabled.** It cut session reads but kept revoked sessions alive for its lifetime, and it failed the tests that sign out other sessions on a password change. Immediate revocation wins.
- **The notification list page still reads the inbox (at most 200 rows) to page it.** It is visited rarely, unlike the bell.
- **No KV single-flight lock on crons.** The atomic leases already stop double work, and the 25 s budget stops pile-ups.
- **No bounded concurrency in the webhook run.** Serial sends inside the budget are predictable on Workers' subrequest limits.
- **Motion stays fully loaded, without LazyMotion.** Moving about 30 components to `m.*` belongs with a motion-skill change, not a review fix (about 25 KB gz).
- **Postgres equality filters use `@>` (served by the GIN index), so the btree indexes go unused for those filters.** `sortBy` and `atMost` use `doc->>` and can be served by expression indexes. Rewriting the filters is left to a Postgres-specific pass.

No deferred minors.
