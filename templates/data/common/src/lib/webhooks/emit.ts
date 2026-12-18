/**
 * @file emit.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The one call features use to announce an event: a delivery for every enabled endpoint of the workspace that subscribed to it. The cron run sends them.
 * @whererun [SERVER]
 */

import {
  type WebhookDelivery,
  webhookDeliveries,
  webhookEndpoints,
} from "@/lib/db/collections/webhooks";
import { scopedRepo } from "@/lib/db/scoped";
import type { Db, Json } from "@/lib/db/types";

/** What emit talks to. `only` sends to that one endpoint whatever it subscribed to (a test send). */
export type EmitDeps = { db: Db; now?: () => Date; only?: string };

/**
 * Queues `event` for the workspace's subscribers.
 * @param orgId The workspace.
 * @param event The event name, e.g. `project.created`.
 * @param data The event's data.
 * @param deps The database and clock.
 * @returns The deliveries made.
 */
export const emit = async (
  orgId: string,
  event: string,
  data: Json,
  { db, now = () => new Date(), only }: EmitDeps,
): Promise<WebhookDelivery[]> => {
  const at = now().toISOString();
  const endpoints = (
    await scopedRepo(db, webhookEndpoints, orgId).findMany({ limit: 200 })
  ).items.filter((e) => e.enabled && (only ? e.id === only : e.events.includes(event)));
  const body = JSON.stringify({ type: event, timestamp: at, data });
  const repo = scopedRepo(db, webhookDeliveries, orgId);
  return Promise.all(
    endpoints.map((e) =>
      repo.insert({
        endpointId: e.id,
        event,
        body,
        status: "pending",
        attempts: 0,
        nextAttemptAt: at,
        lastStatus: null,
        lastError: null,
        createdAt: at,
        deliveredAt: null,
      }),
    ),
  );
};
