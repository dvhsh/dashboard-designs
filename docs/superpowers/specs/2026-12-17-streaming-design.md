# Streaming: SSE routes, stream readers, live query cache

Approved by David 2026-12-17 ("approved, just get to building"). Approach picked by David ("ok go ahead" on A plus the query-cache part of B). Sixth skill of `2026-12-17-skills-roadmap.md`.

## Intent

A generated dashboard can show things as they happen (a build log, a support thread, an activity feed, an AI reply) without each feature hand-writing an `EventSource`, a frame parser, a reconnect loop and a poll fallback. cps-sh/dash wrote that by hand twice (`useTicketStream`, `useBuildLogStream`) and a third time with a fetch reader (AI chat), and every copy needed a fetch inside an effect, which our `effect-fetch` check fails. This skill ships one kit, lets streams keep their data in the TanStack Query cache like every other read, and narrows the check's exception to the kit's own folder.

## Goals

- `skills/dashboard-streaming/SKILL.md`: when to stream and when to poll or refetch, the server route recipe, the client hooks, the query-cache model, proxies that buffer, Coolify and Workers notes, cross-instance fan-out pointers, how to check a page.
- Template code in `src/lib/streaming/` (pure parts, server helper, hooks).
- A sample: the overview activity list goes live.
- The `effect-fetch` check gains a single sanctioned exception, `src/lib/streaming/`, and a check that stream code lives there.

## Non-goals

- WebSockets, two-way channels, presence.
- Cross-instance pub/sub (Redis pub/sub, Durable Objects): SKILL.md points at them; no template code.
- Live charts (a later skill can feed `ChartSpec` rows from the cache; not here).
- `streamedQuery` from TanStack (experimental in v5, no reconnect or fallback).
- An AI chat UI. `readEventStream` covers the transport; the sample does not use AI.

## Anti-goals

- A stream that holds its items in component state the rest of the app cannot see.
- Duplicate or reordered items when SSE and the poll fallback both deliver.
- A stream left open after unmount, or a reconnect storm (no backoff) when the server is down.
- A page that is blank until the stream connects: the first items come from the normal query.
- A proxy that buffers frames until the stream ends, silently: headers prevent it and the poll fallback covers it.
- Copying the kit into a feature folder to dodge the check.

## Approaches

- **Kit in `src/lib/streaming/`, items in the query cache (picked).** Pure parser and merge, a server `sseResponse`, `useEventStream` (EventSource with backoff, poll fallback, pause when hidden) writing into a query key with `setQueryData`, `readEventStream` for fetch-body streams. `effect-fetch` exempts only that folder.
- Full A with hook state (cps shape). Rejected: a second home for server data beside the cache; other components and revisits do not see it.
- `streamedQuery` (B). Rejected as the core: experimental API, async iterable only, no reconnect or poll fallback. Its idea (stream into the cache) is kept.
- Polling only (`refetchInterval`). Kept as the fallback and as SKILL.md's answer for slow-changing data, not as the kit.

## Design

| Part | File | Behaviour |
|---|---|---|
| Limits | `src/constants/streaming.ts` | `STREAM_HEARTBEAT_MS` (15 000, under common proxy idle cutoffs), `STREAM_POLL_MS` (1 500, as cps), `STREAM_BACKOFF` (`{ baseMs: 1000, maxMs: 30_000 }`), `STREAM_ITEMS_MAX` (cap on items kept in a cache entry). |
| Frames | `src/lib/streaming/sse.ts` | Pure. `parseSse(chunk, carry) => { frames, carry }`: SSE frames (`event`, `data` joined over lines, `id`, comments ignored, CRLF and LF), partial chunks carried. `formatSse({ event?, data, id? })` for the server. |
| Merge | `src/lib/streaming/merge.ts` | Pure. `mergeBySeq(prev, incoming, { order, max })`: dedupe by `seq`, keep order (`asc` for logs, `desc` for feeds), trim to `max`. `lastSeq(items)` for the cursor. |
| Backoff | `src/lib/streaming/backoff.ts` | Pure. `backoffDelay(attempt, rule, random)`: exponential with full jitter, capped. |
| Server | `src/lib/streaming/sse-response.ts` | `sseResponse(req, start: (send, signal) => cleanup)`: a `ReadableStream` with headers `content-type: text/event-stream`, `cache-control: no-cache, no-transform`, `x-accel-buffering: no`; a comment heartbeat every `STREAM_HEARTBEAT_MS`; closes and runs cleanup on `req.signal` abort. Works on Node (Coolify) and Workers. |
| Client, SSE | `src/lib/streaming/use-event-stream.ts` | `useEventStream({ url, queryKey, events, after, poll })`: opens `EventSource(url?after=<cursor>)`; each named event's parsed `data` goes through a handler `(prev, payload) => next` applied with `queryClient.setQueryData`; on error closes, waits `backoffDelay`, reconnects with the latest cursor; after the first error it also polls `poll.url?after=<cursor>` every `STREAM_POLL_MS` until SSE delivers again; pauses while `document.hidden` and resumes with the cursor; closes on unmount. Returns `{ status: "connecting" \| "live" \| "polling" \| "paused" }`. |
| Client, fetch | `src/lib/streaming/read-event-stream.ts` | `readEventStream(res, onFrame, signal)`: reads `res.body` through `parseSse` for streams `EventSource` cannot open (POST bodies, custom headers). |
| Status | `src/components/shared/stream-status.tsx` | Small dot + label (Live, Reconnecting, Paused), `role="status"`, text not colour alone. |
| Sample | `src/lib/sample/activity-data.ts`, `src/app/api/activity/stream/route.ts`, `src/app/api/activity/route.ts`, overview `activity.tsx` | Events gain `seq`. The store gains `subscribe(listener)` and an in-memory ticker that adds a sample event every few seconds while someone listens. `/api/activity?after=` returns newer events (the poll path); `/api/activity/stream` uses `sseResponse`. The overview list keeps its `useQuery` and adds `useEventStream` on the same key; archive still works on the merged list. `StreamStatus` in the card header. |

## Checks

- `checkEffectFetch` passes files under `src/lib/streaming/` and nothing else; its message points to `useEventStream`.
- `checkStreamHome` (`tests/architecture/rules/streaming.ts`): `new EventSource(`, `.getReader(` on a response body, or `text/event-stream` outside `src/lib/streaming/` fails (route handlers call `sseResponse`).
- Unit tests: `parseSse` (split chunks, multi-line data, CRLF, comments, `id`), `formatSse`, `mergeBySeq` (dedupe, both orders, cap), `backoffDelay` (growth, cap, jitter bounds), `sseResponse` (headers, heartbeat with fake timers, cleanup on abort), `readEventStream`, `useEventStream` with a fake `EventSource` (writes into the cache, reconnect with cursor, poll fallback dedupes against SSE, pause on hidden, closes on unmount), sample store `subscribe` and `after`.

## Constraints

- Arrow functions, file headers, JSDoc, tests mirroring `src/`, no tests for markup or styling alone.
- No new dependency.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, `next build` (pg) and OpenNext build (d1); `bench:a11y` and `bench:mobile` green on e2e-pg.
- No Cloudflare deploys.

## Left to the builder

Exact ticker interval and sample titles, `STREAM_ITEMS_MAX` value, status dot look, fake `EventSource` shape in tests, how the poll fallback stops once SSE is live again.

## Verification

Plugin check; the four generated apps as above; bench a11y and mobile on e2e-pg; a manual look at the overview with the stream route blocked (poll path) and with the tab hidden. One review at the end.

## Settled after the builder check (Claude's calls)

- **Benches and an open stream.** The benches wait for `networkidle`, which an open `EventSource` never reaches. `bench/app.ts` gains one shared step: each page blocks `**/stream` routes (`page.route(..., abort)`), so the page takes the poll path. The ticker runs only while a stream listener is subscribed, so a blocked stream adds no rows and axe and mobile runs stay deterministic. The live path is covered by unit tests and the manual check.
- **Workers.** The sample has to build and do no harm on pgcf and d1, not fan out. The ticker starts lazily inside the stream request and stops on its cleanup; no timer runs at module scope. SKILL.md says the in-memory sample is per instance (per isolate on Workers) and that real fan-out needs Redis pub/sub (Coolify) or a Durable Object (Workers). `sseResponse` itself works on both.
- **`seq` and the cache shape.** The store keeps one global counter; seed events get `seq` 1 to 4, newest first stays the order (`desc`). The cache under `queryKeys.activity()` stays a bare `ActivityEvent[]`. `GET /api/activity` with no `after` returns the full list (the store is capped at `STREAM_ITEMS_MAX`, so it matches the cache cap), and a refetch replaces the merged cache: the server is the truth, the stream only gets ahead of it. With `after`, it returns only newer events.
- **Where checks are tested.** `checkStreamHome` lives in the template's `tests/architecture/rules/streaming.ts`, registered in `architecture.test.ts`, with plugin-side tests in `tests/rules/streaming.test.ts` like every other rule; the `effect-fetch` exemption gets a case in `tests/rules/performance.test.ts`. The skill is registered wherever the plugin's existing checks require (README, CHANGELOG, `plugin.json`, stack SKILL.md).

## Review (2026-12-17)

Built as planned, with these changes: `useEventStream` is generic over the cached data and its handlers return the next data; `sseResponse`'s `start` must return a cleanup; `stream-home` flags `.getReader(` only in `"use client"` files (`src/lib/http/body.ts` reads request bodies on the server); `StreamStatus` is plain text, not a live region (`live-regions` allows only the announcer); `listActivity` stays argument-free for `prefetchQuery` and `listActivityAfter` serves `after`; the bench's `prepareContext` adds the cookies and blocks stream routes; the hook's test sets jsdom from its file header.

Fixed after review, each with a test that failed first: the sample ticker runs per stream inside its own request (on Workers one request cannot write to another's response); only a real event resets the reconnect delay, so a stream that opens and drops at once still backs off, and every wait is at least half its ceiling; the cursor is a high-water mark, so archiving the newest row cannot pull it back; a stream with no poll fallback reports `offline`; adding an event name reconnects so it is heard; a `start` that throws errors the stream and stops the heartbeat; `stream-home` catches `new window.EventSource(` and `new globalThis.EventSource(`; the bench blocks only `/api/…/stream`. The missed-event window in the stream route went with the per-stream ticker. `text/event-stream` outside the kit stays a finding on purpose: a proxy route belongs in `src/lib/streaming/` too.

No deferred minors.
