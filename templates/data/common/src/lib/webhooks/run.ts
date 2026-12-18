/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cron run: sends the deliveries that are due. Each is claimed with a lease first, so overlapping runs send it once (delivery is still at least once: receivers dedupe on webhook-id), its URL is checked again against today's rules, and one failing endpoint never holds up the rest.
 * @whererun [SERVER]
 */

import { webhookDeliveries, webhookEndpoints } from "@/lib/db/collections/webhooks";
import { dueDeliveries, scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { env } from "@/lib/env";
import { reportError } from "@/lib/observability/report-error";
import { attempt, DELIVERY_TIMEOUT_MS } from "@/lib/webhooks/deliver";
import { checkWebhookUrl } from "@/lib/webhooks/url";

/** How long a claim holds before another run may take the delivery. */
const LEASE_MS = DELIVERY_TIMEOUT_MS + 30_000;

/**
 * Sends up to `limit` due deliveries.
 * @param deps The database, fetch, clock, batch size and whether this is production.
 * @returns How many were attempted.
 */
export const runDue = async ({
  db,
  fetcher,
  now = () => new Date(),
  limit = 50,
  production = env.NODE_ENV === "production",
}: {
  db: Db;
  fetcher?: typeof fetch;
  now?: () => Date;
  limit?: number;
  production?: boolean;
}): Promise<{ sent: number }> => {
  let sent = 0;
  for (const due of await dueDeliveries(db, now(), limit)) {
    try {
      const deliveries = scopedRepo(db, webhookDeliveries, due.orgId);
      const lease = crypto.randomUUID();
      await deliveries.update(due.id, {
        lease,
        nextAttemptAt: new Date(now().getTime() + LEASE_MS).toISOString(),
      });
      // Another run claimed it after us: it is theirs.
      const delivery = await deliveries.findById(due.id);
      if (!delivery || delivery.lease !== lease || delivery.status !== "pending") continue;
      const endpoint = await scopedRepo(db, webhookEndpoints, due.orgId).findById(
        delivery.endpointId,
      );
      const refused = endpoint ? checkWebhookUrl(endpoint.url, { production }) : "endpoint off";
      if (!endpoint || !endpoint.enabled || refused) {
        await deliveries.update(delivery.id, {
          status: "failed",
          lastError: refused ?? "endpoint off",
        });
        continue;
      }
      await attempt(delivery, endpoint, { db, fetcher, now });
      sent++;
    } catch (error) {
      reportError("error", error, { area: "webhooks", step: "run", deliveryId: due.id });
    }
  }
  return { sent };
};
