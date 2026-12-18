/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cron run: sends the deliveries that are due, each on its own, so one failing endpoint never holds up the rest.
 * @whererun [SERVER]
 */

import { webhookDeliveries, webhookEndpoints } from "@/lib/db/collections/webhooks";
import { dueDeliveries, scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { reportError } from "@/lib/observability/report-error";
import { attempt } from "@/lib/webhooks/deliver";

/**
 * Sends up to `limit` due deliveries.
 * @param deps The database, fetch, clock and batch size.
 * @returns How many were attempted.
 */
export const runDue = async ({
  db,
  fetcher,
  now = () => new Date(),
  limit = 50,
}: {
  db: Db;
  fetcher?: typeof fetch;
  now?: () => Date;
  limit?: number;
}): Promise<{ sent: number }> => {
  let sent = 0;
  for (const delivery of await dueDeliveries(db, now(), limit)) {
    try {
      const endpoint = await scopedRepo(db, webhookEndpoints, delivery.orgId).findById(
        delivery.endpointId,
      );
      if (!endpoint || !endpoint.enabled) {
        await scopedRepo(db, webhookDeliveries, delivery.orgId).update(delivery.id, {
          status: "failed",
          lastError: "endpoint off",
        });
        continue;
      }
      await attempt(delivery, endpoint, { db, fetcher, now });
      sent++;
    } catch (error) {
      reportError("error", error, { area: "webhooks", step: "run", deliveryId: delivery.id });
    }
  }
  return { sent };
};
