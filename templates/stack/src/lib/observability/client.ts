/**
 * @file client.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Browser senders: crash reports to /api/client-error and batched vitals to /api/vitals. Best effort, never throw.
 * @whererun [CLIENT]
 */

import { MAX_ERROR_MESSAGE, MAX_PATHNAME, MAX_VITALS } from "@/lib/observability/limits";
// Types only: a value import from schemas.ts would put zod in the browser bundle.
import type { ClientErrorReport, ClientVital } from "@/lib/observability/schemas";

/**
 * Post a crash report. `keepalive` lets it finish while the page unloads. Never rejects.
 * @param report Message, digest and pathname.
 * @param fetcher fetch, injectable for tests.
 */
export const sendClientError = async (
  report: ClientErrorReport,
  fetcher: typeof fetch = fetch,
): Promise<void> => {
  try {
    await fetcher("/api/client-error", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...report, message: report.message.slice(0, MAX_ERROR_MESSAGE) }),
      keepalive: true,
    });
  } catch {
    // Reporting must not report its own failure.
  }
};

/** A vitals buffer. */
export type VitalsQueue = { push: (vital: ClientVital) => void; flush: () => void };

/**
 * Buffer vitals and send them grouped by path, at most 20 per body. Each vital keeps the path
 * current when it was pushed, so earlier pages keep their route after client navigation.
 * `flush` empties the queue first, so a repeat flush cannot send twice.
 * @param send Sends one JSON body (usually `navigator.sendBeacon`).
 * @param path The current pathname.
 */
export const createVitalsQueue = (
  send: (body: string) => boolean,
  path: () => string = () => location.pathname,
): VitalsQueue => {
  let queue: { pathname: string; vital: ClientVital }[] = [];
  return {
    push: (vital) => {
      queue.push({ pathname: path().slice(0, MAX_PATHNAME), vital });
    },
    flush: () => {
      const items = queue;
      queue = [];
      // A plain loop, not Map.groupBy: that needs Safari 17.4+.
      const groups = new Map<string, typeof items>();
      for (const item of items)
        groups.set(item.pathname, [...(groups.get(item.pathname) ?? []), item]);
      for (const [pathname, group] of groups) {
        for (let i = 0; i < group.length; i += MAX_VITALS) {
          const vitals = group.slice(i, i + MAX_VITALS).map((item) => item.vital);
          send(JSON.stringify({ pathname, vitals }));
        }
      }
    },
  };
};
