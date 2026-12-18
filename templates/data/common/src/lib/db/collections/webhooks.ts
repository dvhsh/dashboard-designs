/**
 * @file webhooks.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A workspace's webhook endpoints and the deliveries sent to them.
 * @whererun [SERVER]
 */

import { defineOrgCollection } from "@/lib/db/types";

/** Where a workspace's events go. `secret` signs them and is never shown after creation. */
export type WebhookEndpoint = {
  id: string;
  orgId: string;
  url: string;
  secret: string;
  events: string[];
  enabled: boolean;
  createdAt: string;
};

/** One event for one endpoint, and how sending it went. */
export type WebhookDelivery = {
  id: string;
  orgId: string;
  endpointId: string;
  event: string;
  body: string;
  status: "pending" | "ok" | "failed";
  attempts: number;
  nextAttemptAt: string;
  lastStatus: number | null;
  lastError: string | null;
  createdAt: string;
  deliveredAt: string | null;
  /** Which run holds it right now, so overlapping runs send it once. */
  lease?: string | null;
};

/** Endpoints, by workspace. */
export const webhookEndpoints = defineOrgCollection<WebhookEndpoint>("webhook_endpoints");

/** Deliveries, by workspace, endpoint and due time. */
export const webhookDeliveries = defineOrgCollection<WebhookDelivery>("webhook_deliveries", [
  { fields: ["status", "nextAttemptAt"] },
  { fields: ["endpointId"] },
]);
