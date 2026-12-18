/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The webhook cron: sends deliveries that are due. Call it every minute with `Authorization: Bearer $CRON_SECRET`.
 * @whererun [SERVER]
 */

import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { refuseWithoutBearer } from "@/lib/http/bearer";
import { runDue } from "@/lib/webhooks/run";

/** Runs one batch; answers how many were sent. */
export const POST = async (request: Request): Promise<Response> => {
  const refused = await refuseWithoutBearer(request, { secret: env.CRON_SECRET });
  if (refused) return refused;
  return Response.json(await runDue({ db: await getDb() }), {
    headers: { "cache-control": "no-store" },
  });
};
