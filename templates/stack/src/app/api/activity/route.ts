/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/activity: the overview's events, read by the browser's query cache when
 *   the prefetched copy goes stale.
 * @whererun [SERVER]
 */

import { listActivity } from "@/lib/sample/activity-data";

/** The current events. */
export const GET = async (): Promise<Response> =>
  Response.json({ items: await listActivity() }, { headers: { "Cache-Control": "no-store" } });
