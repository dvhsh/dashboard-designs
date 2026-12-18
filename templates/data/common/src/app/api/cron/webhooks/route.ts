/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The webhook cron: sends deliveries that are due. Call it every minute with `Authorization: Bearer $CRON_SECRET`; wrong secrets are throttled per client.
 * @whererun [SERVER]
 */

import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { refuseWithoutBearer } from "@/lib/http/bearer";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { getKv } from "@/lib/kv-store";
import { runDue } from "@/lib/webhooks/run";

/** Wrong secrets allowed per client per minute. */
const FAILURES = { scope: "cron-auth", limit: 10, windowSeconds: 60 };

/** Runs one batch; answers how many were sent. */
export const POST = async (request: Request): Promise<Response> => {
  const refused = await refuseWithoutBearer(request, {
    secret: env.CRON_SECRET,
    failures: { limiter: createRateLimiter({ kv: getKv() }), rule: FAILURES },
  });
  if (refused) return refused;
  return Response.json(await runDue({ db: await getDb() }), {
    headers: { "cache-control": "no-store" },
  });
};
