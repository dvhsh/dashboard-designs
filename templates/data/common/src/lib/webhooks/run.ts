/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cron run: sends the deliveries that are due. Each is claimed with a lease first, so overlapping runs send it once (delivery is still at least once: receivers dedupe on webhook-id), its URL is checked again against today's rules, and one failing endpoint never holds up the rest.
 * @whererun [SERVER]
 */

import {
  type WebhookDelivery,
  webhookDeliveries,
  webhookEndpoints,
} from "@/lib/db/collections/webhooks";
import { dueDeliveries, scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { env } from "@/lib/env";
import { reportError } from "@/lib/observability/report-error";
import { attempt, DELIVERY_TIMEOUT_MS } from "@/lib/webhooks/deliver";
import { resolveHost } from "@/lib/webhooks/resolve";
import { checkResolved, checkWebhookUrl } from "@/lib/webhooks/url";

/** How long a claim holds before another run may take the delivery. */
const LEASE_MS = DELIVERY_TIMEOUT_MS + 30_000;

/**
 * Claims a delivery as seen in `due`: atomic, so of two runs holding the same view only one wins.
 * @param db The database.
 * @param due The delivery as this run read it.
 * @param now The current time.
 * @returns The claimed delivery, or null.
 */
export const claimDelivery = (
  db: Db,
  due: WebhookDelivery,
  now: Date,
): Promise<WebhookDelivery | null> =>
  scopedRepo(db, webhookDeliveries, due.orgId).updateIf(
    due.id,
    { status: "pending", lease: due.lease ?? null, nextAttemptAt: due.nextAttemptAt },
    { lease: crypto.randomUUID(), nextAttemptAt: new Date(now.getTime() + LEASE_MS).toISOString() },
  );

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
  budgetMs = 25_000,
  resolve = resolveHost,
}: {
  db: Db;
  fetcher?: typeof fetch;
  now?: () => Date;
  limit?: number;
  production?: boolean;
  /** Stop starting deliveries after this long; the next run takes the rest. */
  budgetMs?: number;
  /** Resolves a host to its addresses; injectable for tests. */
  resolve?: (host: string) => Promise<string[]>;
}): Promise<{ sent: number }> => {
  let sent = 0;
  const started = Date.now();
  for (const due of await dueDeliveries(db, now(), limit)) {
    // A wall-time budget, so a run ends well inside a minute and runs never pile up.
    if (Date.now() - started > budgetMs) break;
    try {
      const deliveries = scopedRepo(db, webhookDeliveries, due.orgId);
      // Another run claimed it after we read it: it is theirs.
      const delivery = await claimDelivery(db, due, now());
      if (!delivery) continue;
      const endpoint = await scopedRepo(db, webhookEndpoints, due.orgId).findById(
        delivery.endpointId,
      );
      const refused = endpoint
        ? (checkWebhookUrl(endpoint.url, { production }) ??
          (production
            ? checkResolved(await resolve(new URL(endpoint.url).hostname.replace(/^\[|\]$/g, "")))
            : null))
        : "endpoint off";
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
