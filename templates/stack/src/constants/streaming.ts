/**
 * @file streaming.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Streaming limits: heartbeat under common proxy idle cutoffs, poll fallback interval,
 *   reconnect backoff and the cap on streamed items kept in one cache entry.
 * @whererun [SHARED]
 */

/** A comment frame this often keeps proxies from closing an idle stream. */
export const STREAM_HEARTBEAT_MS = 15_000;

/** How often the poll fallback asks for newer items while the stream is down. */
export const STREAM_POLL_MS = 1_500;

/** Reconnect delay: doubles from `baseMs` per failed attempt, never above `maxMs`. */
export const STREAM_BACKOFF = { baseMs: 1_000, maxMs: 30_000 } as const;

/** Most streamed items one cache entry keeps; the oldest drop first. */
export const STREAM_ITEMS_MAX = 50;
