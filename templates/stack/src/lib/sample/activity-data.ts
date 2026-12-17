/**
 * @file activity-data.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample activity store for the overview, held in memory. Events carry a rising `seq`
 *   so a stream and its poll fallback can ask for what is newer. While someone listens, a ticker adds
 *   a sample event every few seconds. Memory is per instance (per isolate on Workers): real fan-out
 *   across instances needs Redis pub/sub or a Durable Object. A data tier replaces it with a
 *   repository on getDb().
 * @whererun [SERVER]
 */

import { STREAM_ITEMS_MAX } from "@/constants/streaming";

/** One overview event. `seq` rises with every new event; the list is newest first. */
export type ActivityEvent = {
  id: string;
  seq: number;
  title: string;
  time: string;
  kind: "info" | "error";
};

/** How often the ticker adds a sample event while a stream listens. */
export const ACTIVITY_TICK_MS = 5_000;

const SEED: ActivityEvent[] = [
  { id: "e1", seq: 4, title: "Deploy finished", time: "2m ago", kind: "info" },
  { id: "e2", seq: 3, title: "Payment webhook failed", time: "9m ago", kind: "error" },
  { id: "e3", seq: 2, title: "New member joined", time: "1h ago", kind: "info" },
  { id: "e4", seq: 1, title: "Rate limit hit on /api/export", time: "3h ago", kind: "error" },
];

const SAMPLES: Pick<ActivityEvent, "title" | "kind">[] = [
  { title: "Invoice paid", kind: "info" },
  { title: "Build started", kind: "info" },
  { title: "Export timed out", kind: "error" },
  { title: "Member invited", kind: "info" },
];

let events = [...SEED];
let nextSeq = 5;
const listeners = new Set<(event: ActivityEvent) => void>();
let ticker: ReturnType<typeof setInterval> | undefined;

const addSample = () => {
  const seq = nextSeq++;
  const sample = SAMPLES[seq % SAMPLES.length] as (typeof SAMPLES)[number];
  const event: ActivityEvent = { id: `e${seq}`, seq, time: "just now", ...sample };
  events = [event, ...events].slice(0, STREAM_ITEMS_MAX);
  for (const listener of listeners) listener(event);
};

/** Current events, newest first. */
export const listActivity = async (): Promise<ActivityEvent[]> => [...events];

/**
 * Events newer than `after`, newest first: what a reconnecting stream or a poll missed.
 * @param after The highest seq the client holds.
 */
export const listActivityAfter = async (after: number): Promise<ActivityEvent[]> =>
  events.filter((e) => e.seq > after);

/**
 * Calls `listener` with each new event. The first listener starts the ticker; the last one to
 * leave stops it, so nothing runs while no one watches.
 * @param listener Gets each new event.
 * @returns Unsubscribe.
 */
export const subscribeActivity = (listener: (event: ActivityEvent) => void): (() => void) => {
  listeners.add(listener);
  ticker ??= setInterval(addSample, ACTIVITY_TICK_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(ticker);
    ticker = undefined;
  };
};

/**
 * Archives one event.
 * @param id The event's id; unknown ids throw.
 */
export const archiveActivity = async (id: string): Promise<void> => {
  if (!events.some((e) => e.id === id)) throw new Error(`no event ${id}`);
  events = events.filter((e) => e.id !== id);
};
