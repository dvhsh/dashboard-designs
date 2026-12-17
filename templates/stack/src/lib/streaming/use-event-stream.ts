/**
 * @file use-event-stream.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Follows a server-sent event stream into the query cache: each event updates one
 *   query key, a dropped stream reconnects past the latest item with growing delays and polls in
 *   the meantime, and a hidden tab closes the stream until it is visible again.
 * @whererun [CLIENT]
 */

"use client";

import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { STREAM_BACKOFF, STREAM_POLL_MS } from "@/constants/streaming";
import { backoffDelay } from "./backoff";

/**
 * connecting: opening; live: stream open; polling: stream down, polling meanwhile; offline: stream
 * down with no poll fallback; paused: tab hidden.
 */
export type StreamStatus = "connecting" | "live" | "polling" | "offline" | "paused";

/** What to follow and how each message changes the cached data `T`. */
export type EventStreamOptions<T> = {
  /** The stream route. `after=<cursor>` is appended. */
  url: string;
  /** The query whose data the stream keeps current; its first load is a normal useQuery. */
  queryKey: QueryKey;
  /** The seq to ask past, from the cached data (usually `lastSeq`). */
  cursor: (data: T | undefined) => number;
  /**
   * Per event name: the cached data after this payload (parsed JSON). Malformed frames skip. A
   * real event resets the reconnect delay; an open that drops at once does not.
   */
  events: Record<string, (prev: T | undefined, payload: unknown) => T>;
  /** While the stream is down: a JSON route asked `after=<cursor>`, and how its body merges. */
  poll?: { url: string; apply: (prev: T | undefined, body: unknown) => T };
};

const withAfter = (url: string, after: number) =>
  `${url}${url.includes("?") ? "&" : "?"}after=${after}`;

/**
 * Keeps `queryKey` live from an event stream. Render the data with useQuery on the same key.
 * @param opts Stream, key, cursor, event handlers and the optional poll fallback.
 */
export const useEventStream = <T>(opts: EventStreamOptions<T>): { status: StreamStatus } => {
  const client = useQueryClient();
  const [status, setStatus] = useState<StreamStatus>("connecting");
  const latest = useRef(opts);
  latest.current = opts;
  const { url, queryKey } = opts;
  const keyText = JSON.stringify(queryKey);
  const names = Object.keys(opts.events).sort().join("\n");

  // biome-ignore lint/correctness/useExhaustiveDependencies: keyText stands for queryKey; names reconnects when the event set changes.
  useEffect(() => {
    const key = queryKey;
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let requests = new AbortController();
    let attempt = 0;
    let stopped = false;
    // The highest cursor seen: removing the newest item from the cache (an archive) must not make
    // the next reconnect or poll ask for it again.
    let high = 0;
    const after = () => {
      high = Math.max(high, latest.current.cursor(client.getQueryData<T>(key)));
      return high;
    };
    const write = (next: (prev: T | undefined) => T) => {
      client.setQueryData<T>(key, next);
      after();
    };

    const stopPolling = () => {
      clearInterval(poll);
      poll = undefined;
      requests.abort();
      requests = new AbortController();
    };
    const startPolling = () => {
      const fallback = latest.current.poll;
      if (!fallback) return setStatus("offline");
      setStatus("polling");
      if (poll) return;
      poll = setInterval(async () => {
        try {
          const res = await fetch(withAfter(fallback.url, after()), { signal: requests.signal });
          if (!res.ok) return;
          const body: unknown = await res.json();
          if (stopped || requests.signal.aborted) return;
          write((prev) => fallback.apply(prev, body));
        } catch {
          // a failed poll waits for the next tick
        }
      }, STREAM_POLL_MS);
    };
    const close = () => {
      source?.close();
      source = null;
      clearTimeout(retry);
      stopPolling();
    };
    const connect = () => {
      if (stopped) return;
      const es = new EventSource(withAfter(url, after()));
      source = es;
      es.addEventListener("open", () => {
        stopPolling();
        setStatus("live");
      });
      for (const name of Object.keys(latest.current.events)) {
        es.addEventListener(name, (e) => {
          let payload: unknown;
          try {
            payload = JSON.parse((e as MessageEvent<string>).data);
          } catch {
            return;
          }
          const handle = latest.current.events[name];
          if (!handle) return;
          attempt = 0;
          write((prev) => handle(prev, payload));
        });
      }
      es.addEventListener("error", () => {
        es.close();
        if (source === es) source = null;
        startPolling();
        clearTimeout(retry);
        retry = setTimeout(connect, backoffDelay(attempt++, STREAM_BACKOFF));
      });
    };
    const onVisibility = () => {
      close();
      if (document.hidden) return setStatus("paused");
      attempt = 0;
      setStatus("connecting");
      connect();
    };

    if (document.hidden) setStatus("paused");
    else connect();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      close();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [client, url, keyText, names]);

  return { status };
};
