/**
 * @file deliver.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One delivery attempt: a signed POST that must answer 2xx within 10 s, redirects not followed. A failure waits for the next backoff step; after the last one the delivery is given up.
 * @whererun [SERVER]
 */

import {
  type WebhookDelivery,
  type WebhookEndpoint,
  webhookDeliveries,
} from "@/lib/db/collections/webhooks";
import { scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { signature } from "@/lib/webhooks/sign";

/** Waits before each retry: 1 min, 5 min, 30 min, 2 h, 6 h, 24 h. Then the delivery fails. */
export const RETRY_AFTER_MS = [
  60_000, 300_000, 1_800_000, 7_200_000, 21_600_000, 86_400_000,
] as const;

/** How long a receiver has to answer. */
export const DELIVERY_TIMEOUT_MS = 10_000;

/** What attempt talks to. */
export type AttemptDeps = { db: Db; fetcher?: typeof fetch; now?: () => Date };

/**
 * Sends one delivery and records the outcome.
 * @param delivery The delivery.
 * @param endpoint Its endpoint.
 * @param deps The database, fetch and clock.
 * @returns The delivery as stored after the attempt.
 */
export const attempt = async (
  delivery: WebhookDelivery,
  endpoint: WebhookEndpoint,
  { db, fetcher = fetch, now = () => new Date() }: AttemptDeps,
): Promise<WebhookDelivery> => {
  const at = now();
  const timestamp = Math.floor(at.getTime() / 1000);
  let lastStatus: number | null = null;
  let lastError: string | null = null;
  try {
    const res = await fetcher(endpoint.url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
      headers: {
        "content-type": "application/json",
        "webhook-id": delivery.id,
        "webhook-timestamp": String(timestamp),
        "webhook-signature": await signature(
          endpoint.secret,
          delivery.id,
          timestamp,
          delivery.body,
        ),
      },
      body: delivery.body,
    });
    lastStatus = res.status;
  } catch (error) {
    lastError = (error as { name?: string })?.name ?? "Error";
  }
  const attempts = delivery.attempts + 1;
  const ok = lastStatus !== null && lastStatus >= 200 && lastStatus < 300;
  const wait = RETRY_AFTER_MS[delivery.attempts];
  const patch = ok
    ? {
        status: "ok" as const,
        attempts,
        lastStatus,
        lastError: null,
        deliveredAt: at.toISOString(),
      }
    : wait === undefined
      ? { status: "failed" as const, attempts, lastStatus, lastError }
      : {
          status: "pending" as const,
          attempts,
          lastStatus,
          lastError,
          nextAttemptAt: new Date(at.getTime() + wait).toISOString(),
        };
  return (
    (await scopedRepo(db, webhookDeliveries, delivery.orgId).update(delivery.id, patch)) ?? {
      ...delivery,
      ...patch,
    }
  );
};
