# Streaming Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A streaming kit in `src/lib/streaming/` (SSE parser, merge, backoff, `sseResponse`, `readEventStream`, `useEventStream` writing into the query cache), a live overview activity sample, and the narrowed `effect-fetch` exception plus `stream-home` check.

**Architecture:** Pure parts are plain modules. `sseResponse` builds a `ReadableStream` with heartbeat and abort cleanup. `useEventStream` owns an `EventSource` with backoff, poll fallback and hidden-tab pause, and applies each payload to a TanStack Query key through `setQueryData`. Benches block `**/stream` so pages take the poll path.

**Tech Stack:** Next 16, React 19, TanStack Query 5, Vitest (+ jsdom), Biome, Playwright bench.

**Spec:** `docs/superpowers/specs/2026-12-17-streaming-design.md`

## Global Constraints

- Arrow functions only; file header (`@file`, `@author {{owner}} (@{{github}})`, `@created {{created}}`, `@description`, `@whererun`) before `"use client"`; JSDoc on every export.
- Tests in `templates/stack/tests/` mirroring `src/`; every `src/lib` module has a test; no markup or styling tests.
- No new dependency.
- `effect-fetch` exempts only `src/lib/streaming/`; never an allowlist entry.
- Four apps (pg, mongo, pgcf, d1) green; pg `next build`; d1 OpenNext build; `bench:a11y` and `bench:mobile` green on e2e-pg. No Cloudflare deploys.

## Review Focus

- A chunk boundary inside a frame, a `\r\n`, or a `data:` with no space: `parseSse` must still yield the same frames (Task 1 split-chunk test).
- SSE and poll both delivering the same `seq`: one row (Task 3 dedupe test).
- Server down: reconnect delays grow and cap, never a tight loop (Task 1 backoff + Task 3 reconnect test).
- Unmount mid-stream: `EventSource` closed, poll timer cleared, no `setQueryData` after (Task 3 unmount test).
- Archive while live: the optimistic removal is not undone by the next stream frame (Task 5: stream merge only adds `seq` above the cursor).

---

### Task 1: Constants and pure parts

**Files:** Create `src/constants/streaming.ts`, `src/lib/streaming/{sse,merge,backoff}.ts`; Test `tests/lib/streaming/{sse,merge,backoff}.test.ts`.

**Interfaces (produces):**
- `STREAM_HEARTBEAT_MS = 15_000`, `STREAM_POLL_MS = 1_500`, `STREAM_BACKOFF = { baseMs: 1_000, maxMs: 30_000 }`, `STREAM_ITEMS_MAX = 50`.
- `type SseFrame = { event: string; data: string; id?: string }` (event defaults `"message"`).
- `parseSse(chunk: string, carry: string): { frames: SseFrame[]; carry: string }`.
- `formatSse(frame: { event?: string; data: unknown; id?: string | number }): string` (data JSON-encoded unless a string).
- `mergeBySeq<T extends { seq: number }>(prev: T[], incoming: T[], opts: { order: "asc" | "desc"; max: number }): T[]`; returns `prev` itself when nothing new.
- `lastSeq(items: { seq: number }[]): number` (max seq, 0 when empty).
- `backoffDelay(attempt: number, rule: { baseMs: number; maxMs: number }, random?: () => number): number` = `random() * min(maxMs, baseMs * 2 ** attempt)`.

- [ ] Tests: frames across two chunks equal one-chunk parse; multi-line `data` joined by `\n`; CRLF; `:` comment lines skipped; `id` kept; `formatSse` round-trips through `parseSse`; `mergeBySeq` dedupes, sorts asc/desc, trims to `max` keeping newest, returns same reference on no-op; `backoffDelay` with `random=()=>1` gives 1000, 2000, 4000 … capped at 30000, with `()=>0` gives 0.
- [ ] Run `bun run test tests/lib/streaming`: FAIL (modules missing). Implement. PASS. Commit.

### Task 2: Server response and fetch reader

**Files:** Create `src/lib/streaming/sse-response.ts`, `src/lib/streaming/read-event-stream.ts`; Test mirrors.

**Interfaces:**
- `type Send = (frame: { event?: string; data: unknown; id?: string | number }) => void`.
- `sseResponse(req: Request, start: (send: Send, signal: AbortSignal) => (() => void) | void): Response` with headers `content-type: text/event-stream; charset=utf-8`, `cache-control: no-cache, no-transform`, `x-accel-buffering: no`; writes `: ping\n\n` every `STREAM_HEARTBEAT_MS`; on `req.signal` abort or stream cancel: clears heartbeat, runs cleanup once, closes.
- `readEventStream(res: Response, onFrame: (f: SseFrame) => void, signal?: AbortSignal): Promise<void>`; throws on `!res.ok` or no body; stops on abort.

- [ ] Tests: headers; a `send` arrives as a parsed frame; heartbeat after fake 15 s; abort runs cleanup exactly once; `readEventStream` yields frames from a chunked body and rejects a 500.
- [ ] FAIL, implement, PASS, commit.

### Task 3: `useEventStream`

**Files:** Create `src/lib/streaming/use-event-stream.ts`; Test `tests/lib/streaming/use-event-stream.test.ts` with `// @vitest-environment jsdom` docblock (mirror rule needs it under `tests/lib`).

**Interfaces:**
- `type StreamStatus = "connecting" | "live" | "polling" | "paused"`.
- `useEventStream<P>(opts: { url: string; queryKey: QueryKey; cursor: (data: unknown) => number; events: Record<string, (prev: unknown, payload: P) => unknown>; poll?: { url: string; apply: (prev: unknown, body: unknown) => unknown } }): { status: StreamStatus }`.
- Behaviour: opens `EventSource(url + "?after=" + cursor(cache))`; `open` → `live`, stops polling and resets attempt; each named event JSON-parses `data` (malformed skipped) and `setQueryData(key, prev => handler(prev, payload))`; `error` → close, start poll (if given) at `STREAM_POLL_MS`, status `polling` (or `connecting` without poll), reconnect after `backoffDelay(attempt++)`; `visibilitychange` hidden → close all, `paused`; visible → reconnect; unmount → close, clear timers, ignore late results.

- [ ] Tests with a fake `EventSource` class on `globalThis` and a real `QueryClient`: event writes into cache; reconnect URL carries latest cursor; error starts poll, poll result merged and an SSE duplicate leaves one row; delays use backoff (fake timers); hidden pauses and closes, visible reopens; unmount closes and clears.
- [ ] FAIL, implement, PASS, commit.

### Task 4: Checks

**Files:** Modify `tests/architecture/rules/performance.ts` (`checkEffectFetch` skips `src/lib/streaming/`, message names `useEventStream`); Create `tests/architecture/rules/streaming.ts` (`checkStreamHome`); Modify `tests/architecture/architecture.test.ts`; plugin-side `tests/rules/streaming.test.ts` and a case in `tests/rules/performance.test.ts`.

- `checkStreamHome(root)`: in `src/**/*.{ts,tsx}` outside `src/lib/streaming/`, code (comments and strings blanked, except the `text/event-stream` test reads raw strings) containing `new EventSource(`, `.getReader(`, or the string `text/event-stream` → violation `stream-home`, "stream code lives in src/lib/streaming: use useEventStream, readEventStream or sseResponse".

- [ ] Plugin tests: effect-fetch in `src/lib/streaming/x.ts` passes, same in `src/lib/x.ts` fails; each stream-home trigger fails outside, passes inside; comment mention passes.
- [ ] FAIL, implement, PASS (`bun run test tests/rules`), commit.

### Task 5: Live activity sample and bench

**Files:** Modify `src/lib/sample/activity-data.ts`, `src/app/api/activity/route.ts`, `src/app/(dashboard)/overview/activity.tsx`, `bench/lib/app.ts`, `bench/{a11y,mobile,speed}/run.ts`; Create `src/app/api/activity/stream/route.ts`, `src/components/shared/stream-status.tsx`, `src/lib/query/activity.ts` gains `fetchActivityAfter`; Tests `tests/lib/sample/activity-data.test.ts`, `tests/app/api/activity/stream/route.test.ts`, `tests/app/api/activity/route.test.ts`, `tests/lib/query/activity.test.ts` if absent.

- Store: `ActivityEvent` gains `seq`; seed seq 4..1 newest first; `listActivity(after?: number)`; `subscribe(listener: (e: ActivityEvent) => void): () => void`; first subscriber starts an interval adding a sample event (`seq` = next), last unsubscribe stops it; store capped at `STREAM_ITEMS_MAX`.
- `GET /api/activity?after=n` returns only `seq > n`.
- `GET /api/activity/stream` = `sseResponse` sending each new event as `event: activity`; first frame `ready`.
- `activity.tsx`: `useEventStream({ url: "/api/activity/stream", queryKey: key, cursor: lastSeq, events: { activity: (prev, e) => mergeBySeq(prev ?? [], [e], { order: "desc", max }) }, poll: { url: "/api/activity", apply } })`; `StreamStatus` in the header.
- `StreamStatus({ status })`: `role="status"`, label Live / Reconnecting / Paused, dot uses tokens.
- `bench/lib/app.ts`: `export const STREAM_ROUTES = "**/stream*"` and `blockStreams(context)`; every run calls it after `newContext`.

- [ ] Tests: subscribe receives ticker events and unsubscribe stops the timer (fake timers); `after` filter; stream route sends `ready` then an `activity` frame and cleans up on abort.
- [ ] FAIL, implement, PASS, commit.

### Task 6: Skill and docs

**Files:** Create `skills/dashboard-streaming/SKILL.md`; Modify `skills/dashboard-stack/SKILL.md` (file list), README, CHANGELOG, `.claude-plugin/plugin.json`, the other stage-3 skill descriptions' sibling lists if the plugin check requires.

- [ ] SKILL.md: when to stream vs poll vs refetch; route recipe; `useEventStream` example; cache model; proxies and headers; Coolify vs Workers, fan-out pointers (Redis pub/sub, Durable Objects); the bench's blocked streams; check list.
- [ ] `bun run check` at plugin root PASS; commit.

### Task 7: Gates

- [ ] Sync to e2e-pg, e2e-mongo, e2e-pgcf, e2e-d1; `gate.sh` each; pg `bun run build`; d1 OpenNext build; `bench:a11y`, `bench:mobile` on e2e-pg. Fix and commit anything found.
