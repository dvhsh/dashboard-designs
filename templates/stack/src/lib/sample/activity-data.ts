/**
 * @file activity-data.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample activity store for the overview, held in memory. A data tier replaces it
 *   with a repository on getDb().
 * @whererun [SERVER]
 */

export type ActivityEvent = { id: string; title: string; time: string; kind: "info" | "error" };

const SEED: ActivityEvent[] = [
  { id: "e1", title: "Deploy finished", time: "2m ago", kind: "info" },
  { id: "e2", title: "Payment webhook failed", time: "9m ago", kind: "error" },
  { id: "e3", title: "New member joined", time: "1h ago", kind: "info" },
  { id: "e4", title: "Rate limit hit on /api/export", time: "3h ago", kind: "error" },
];

let events = [...SEED];

/** Current events, newest first. */
export const listActivity = async (): Promise<ActivityEvent[]> => [...events];

/**
 * Archives one event.
 * @param id The event's id; unknown ids throw.
 */
export const archiveActivity = async (id: string): Promise<void> => {
  if (!events.some((e) => e.id === id)) throw new Error(`no event ${id}`);
  events = events.filter((e) => e.id !== id);
};
