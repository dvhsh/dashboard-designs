/**
 * @file activity.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Browser call to GET /api/activity, cancelled through the query's AbortSignal.
 * @whererun [CLIENT]
 */

import type { ActivityEvent } from "@/lib/sample/activity-data";

/**
 * The overview's events.
 * @param signal The query function's signal.
 */
export const fetchActivity = async (signal: AbortSignal): Promise<ActivityEvent[]> => {
  const res = await fetch("/api/activity", { signal });
  if (!res.ok) throw new Error(`activity failed: ${res.status}`);
  return ((await res.json()) as { items: ActivityEvent[] }).items;
};
