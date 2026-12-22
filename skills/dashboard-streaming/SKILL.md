---
name: dashboard-streaming
description: Use when a dashboard-designs page must show things as they happen - a live feed, a build log, a support thread, an AI reply - or when adding a server-sent events route, an EventSource, a fetch body reader, a reconnect or poll fallback, or when effect-fetch or stream-home fails on stream code. Stage 3 of the dashboard-designs flow. Triggers on "live", "real-time", "stream", "SSE", "server-sent events", "EventSource", "event-stream", "push updates", "tail the log", "streaming response", "getReader", "reconnect".
---

# Dashboard streaming

Live data lives in the query cache like every other read. A page loads its first items with `useQuery` (prefetched on the server, so nothing is blank), then `useEventStream` keeps that same query key current from a server-sent events route. When the stream drops, it polls a JSON route and reconnects with growing delays; when the tab is hidden, it closes. All stream code lives in `src/lib/streaming/`: `stream-home` fails `new EventSource(`, a client-side `.getReader(` or a `text/event-stream` anywhere else, and `effect-fetch` exempts only that folder. Never add an allowlist entry for either.

| File | Use |
|---|---|
| `src/constants/streaming.ts` | `STREAM_HEARTBEAT_MS` (15 s), `STREAM_POLL_MS` (1.5 s), `STREAM_BACKOFF` (1 s doubling to 30 s, each wait between half and all of it), `STREAM_ITEMS_MAX` (50) |
| `src/lib/streaming/sse-response.ts` | `sseResponse(req, start)`: the route side |
| `src/lib/streaming/use-event-stream.ts` | `useEventStream(...)`: the browser side, into a query key |
| `src/lib/streaming/read-event-stream.ts` | `readEventStream(res, onFrame, signal)`: streams `EventSource` cannot open |
| `src/lib/streaming/merge.ts` | `mergeBySeq` and `lastSeq`: no duplicates when stream and poll overlap |
| `src/lib/streaming/sse.ts`, `backoff.ts` | framing and reconnect delay |
| `src/components/shared/stream-status.tsx` | Live, Connecting, Reconnecting, Offline, Paused |
| `src/app/api/activity/stream/route.ts`, `overview/activity.tsx` | the sample: the overview activity list, live |

## 1. Stream, poll or refetch

| The data | Use |
|---|---|
| Changes when the user acts | a `useMutation` that updates the cache in place (dashboard-performance) |
| Changes every minute or so, nobody waits on it | `refetchInterval` on the `useQuery` |
| Arrives in bursts and someone is watching: a log, a thread, a feed, progress | `useEventStream` |
| One long reply to one request: an AI answer, an export's progress | `readEventStream` on the `fetch` response |
| Two-way (typing, presence, a shared cursor) | not this skill: a WebSocket on a Durable Object or a separate server |

## 1a. Rate: decide it, do not ask

Classify the stream before writing the route. Read the source in the code and the request; do not ask the user what they already told you.

| Low rate | High rate |
|---|---|
| Things people or jobs do: orders, sign-ups, tickets, comments, log lines, build steps | Things machines sample: metrics, sensors, prices, telemetry, per-request counters |
| Under about 1 event a second per stream, even in bursts | Steady above that, or bounded only by traffic |
| Each item matters on its own | Only the shape over time matters |

- **Low rate**: the pattern below as is. Items live in the normal collections, the route pushes each one as it is written, the cache holds an item list.
- **High rate**: the route never sends raw events. It aggregates on the server into a 30 s tick and sends one point per series per tick, so the client never sees more than that, whatever the source does. The cache holds a time window of points (`mergeBySeq` with `max` sized to the window, `order: "asc"`), and the first load reads the same window. The chart re-renders on the cache update, at most once every 30 s.
- **High rate storage.** Writing every raw sample into the document store does not scale; it is built for records and paged lists. Store rollups (one document per series per interval) through the normal `Repo`, and keep raw samples out of the database. A real time-series store is a new dependency and needs David's OK (`references/dependencies.md`).

Ask one question, and only when: nothing in the code or request names the source, or the data needs raw high-rate history that rollups cannot answer. State your guess in the question, for example "This looks like machine metrics, so I will send a 30 s tick and store per-minute rollups. Is that right?"

## 2. The route

Every item carries a rising `seq`. The route sends what the client missed past `after`, then new items, and cleans up when the client goes.

```ts
// src/app/api/builds/[id]/log/stream/route.ts
export const GET = defineRoute(
  // auth and rate limit first, as any route
  { auth: "user", name: "builds.log.stream", limit: { scope: "build-log", limit: 60, windowSeconds: 60 } },
  async ({ request, actor, params }) => {
    const id = String(params.id ?? "");
    const after = Number(new URL(request.url).searchParams.get("after")) || 0;
    const missed = await listBuildLogAfter(actor as NonNullable<typeof actor>, id, after); // checks access to the build
    return sseResponse(request, (send) => {
      send({ event: "ready", data: {} });
      for (const line of missed) send({ event: "log", data: line, id: line.seq });
      return subscribeBuildLog(id, (line) => send({ event: "log", data: line, id: line.seq }));
    });
  },
);
```

- `defineRoute` comes with the data tier. It sends `no-store, no-transform` on a stream. The sample activity route has no sign-in, so it exports a plain `GET`.
- `start` returns its cleanup (`() => {}` when there is none). It runs once, when the request aborts or the body is cancelled, so unsubscribe there. If `start` throws, the stream errors and the heartbeat stops.
- `sseResponse` sets `content-type: text/event-stream`, `cache-control: no-cache, no-transform` and `x-accel-buffering: no` (nginx and Coolify's proxy), and sends a `: ping` every 15 s so idle proxies keep the connection.
- Keep a JSON route beside it that answers `?after=<seq>` with `{ items }`: the poll fallback.
- Reading `req.url` keeps the route per request; no `connection()` needed.

## 3. The page

```tsx
const key = queryKeys.buildLog(id);
const { data: lines = [] } = useQuery({
  queryKey: key,
  queryFn: ({ signal }) => fetchBuildLog(id, signal),
  staleTime: Number.POSITIVE_INFINITY, // the stream keeps it current
});
const merge = (prev: Line[] | undefined, more: Line[]) =>
  mergeBySeq(prev ?? [], more, { order: "asc", max: STREAM_ITEMS_MAX });
const { status } = useEventStream<Line[]>({
  url: `/api/builds/${id}/log/stream`,
  queryKey: key,
  cursor: (data) => lastSeq(data ?? []),
  events: { log: (prev, line) => merge(prev, [line as Line]) },
  poll: { url: `/api/builds/${id}/log`, apply: (prev, body) => merge(prev, (body as { items: Line[] }).items) },
});
```

- `order: "asc"` for logs and threads (oldest at top), `"desc"` for feeds (newest at top). The cap keeps the newest `max`.
- Malformed frames are skipped. Event names in `events` are the only ones listened to; changing the set reconnects.
- Only a real event resets the reconnect delay. A stream that opens and drops at once (a proxy timeout, a route that throws after `ready`) keeps backing off.
- The cursor never goes down: the hook keeps the highest seq it has seen, so removing the newest item from the cache does not make the next poll or reconnect fetch it again.
- Without `poll`, a dropped stream shows Offline until it reconnects.
- A job that finishes (a build, an export): pass `ended: (data) => …`. Once it returns true, after an event or a poll, the hook closes the stream and the poll for good and reports Ended. `enabled: false` follows nothing and also reports Ended.
- Behind a proxy you cannot stop from buffering, set `poll.whileLive: true`: the poll runs the whole time, not only while the stream is down, and `mergeBySeq` drops the overlap.
- Give the streamed `useQuery` `staleTime: Number.POSITIVE_INFINITY`: the stream catches up from its cursor, so a focus refetch only re-downloads the list. Writes change the key in place (dashboard-performance); an explicit refetch, when one is unavoidable, replaces the merged list, since the server is the truth. An optimistic removal stays removed, because the stream only sends items past the cursor.
- Show `<StreamStatus status={status} />` near the heading. It is plain text, not a live region: a reconnect that heals itself is not worth interrupting a screen reader. Announce what matters (a build failing) with `announce()` from dashboard-feedback.

## 4. Fetch-body streams

`EventSource` only does GET with cookies. For a POST body or custom headers, read the response:

```ts
const res = await fetch("/api/ai/chat", { method: "POST", body, signal });
await readEventStream(res, (frame) => { if (frame.event === "delta") append(frame.data); }, signal);
```

Call it from a mutation or an event handler, not a bare effect, and pass the signal so leaving the page stops the read.

## 5. Proxies and platforms

- **Buffering.** A proxy that buffers holds every frame until the stream ends. The headers above stop nginx, Traefik and Cloudflare from doing it; the poll fallback covers the rest, so a page is never stuck.
- **Coolify (Node).** One process holds the connections. More than one replica, or work done by another process, needs fan-out: publish to Redis (`REDIS_URL` is already there) and subscribe in the route.
- **Cloudflare Workers.** `sseResponse` streams from a Worker as is. Module memory is per isolate, so two requests may see different in-memory state; fan-out across users needs a Durable Object that holds the subscribers. Timers run only while a request is open: start them inside `start`, never at module scope.
- The sample store is in memory and per instance on purpose. It shows the shape, not the fan-out: each stream runs its own ticker inside its own request, and other streams see those events on their next poll or reconnect.

## 6. The bench

An open stream keeps the network busy forever, so `networkidle` never comes. `prepareContext` in `bench/lib/app.ts` aborts every `/stream` request: pages take their poll fallback and hold still for axe and the layout checks. `bench:speed` therefore times pages in their polling state, which loads the same first data. The stream path is covered by unit tests; check it by hand below.

## Check a page

```bash
bun run test tests/architecture tests/lib/streaming
bun run bench:a11y && bun run bench:mobile
```

Then open the page and watch items arrive (Live). In devtools, block `*/stream`: the label says Reconnecting and items still arrive by poll. Unblock: Live again, no duplicates. Switch tabs for a minute: Paused, the connection closes, and it catches up on return.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
