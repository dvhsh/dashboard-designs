/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/activity/stream: the overview's events as server-sent events. Sends
 *   `ready`, then anything past `after` the client missed, then each new event as `activity`.
 * @whererun [SERVER]
 */

import { listActivityAfter, subscribeActivity } from "@/lib/sample/activity-data";
import { sseResponse } from "@/lib/streaming/sse-response";

/**
 * Follows the activity store until the client goes.
 * @param req The request; `after` is the highest seq the client holds.
 */
export const GET = async (req: Request): Promise<Response> => {
  const after = Number(new URL(req.url).searchParams.get("after"));
  const missed = Number.isFinite(after) && after > 0 ? await listActivityAfter(after) : [];
  return sseResponse(req, (send) => {
    send({ event: "ready", data: {} });
    for (const event of missed.toReversed())
      send({ event: "activity", data: event, id: event.seq });
    return subscribeActivity((event) => send({ event: "activity", data: event, id: event.seq }));
  });
};
