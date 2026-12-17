/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/activity: the overview's events, read by the browser's query cache when
 *   the prefetched copy goes stale. With `?after=<seq>` it returns only newer events: the poll
 *   fallback of the activity stream.
 * @whererun [SERVER]
 */

import { listActivity, listActivityAfter } from "@/lib/sample/activity-data";

/**
 * The current events, or those past `after`. Reading the request keeps it per request: a
 * build-time copy would undo every archive.
 * @param req The request; `after` is a seq.
 */
export const GET = async (req: Request): Promise<Response> => {
  const after = Number(new URL(req.url).searchParams.get("after"));
  const items =
    Number.isFinite(after) && after > 0 ? await listActivityAfter(after) : await listActivity();
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
};
