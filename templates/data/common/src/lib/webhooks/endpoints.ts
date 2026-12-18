/**
 * @file endpoints.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Managing a workspace's webhook endpoints (owners and admins): add (the secret is shown once), turn on or off, rotate the secret, delete, list deliveries, resend, and a test send.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import {
  type WebhookDelivery,
  type WebhookEndpoint,
  webhookDeliveries,
  webhookEndpoints,
} from "@/lib/db/collections/webhooks";
import { scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { emit } from "@/lib/webhooks/emit";
import { WEBHOOK_EVENTS } from "@/lib/webhooks/events";
import { newSecret } from "@/lib/webhooks/sign";
import { checkWebhookUrl } from "@/lib/webhooks/url";
import { requireMember } from "@/lib/workspaces/membership";

export { WEBHOOK_EVENTS };

/** What these talk to. `production` decides whether http://localhost is allowed. */
export type EndpointDeps = { auth: Auth; db: Db; production: boolean; now?: () => Date };

/** An endpoint as lists show it: never its secret. */
export type EndpointRow = Omit<WebhookEndpoint, "secret" | "orgId">;

const manager = async (actor: Actor, auth: Auth) =>
  (await requireMember(actor, { auth }, ["owner", "admin"])).orgId;
const row = ({ secret: _s, orgId: _o, ...rest }: WebhookEndpoint): EndpointRow => rest;

/**
 * The workspace's endpoints.
 * @param actor The caller.
 * @param deps Auth and database.
 */
export const listEndpoints = async (
  actor: Actor,
  { auth, db }: EndpointDeps,
): Promise<EndpointRow[]> =>
  (
    await scopedRepo(db, webhookEndpoints, await manager(actor, auth)).findMany({ limit: 200 })
  ).items.map(row);

/**
 * Adds an endpoint.
 * @param actor The caller.
 * @param input URL and events.
 * @param deps Auth, database, mode and clock.
 * @returns The endpoint and its secret, shown this once.
 */
export const createEndpoint = async (
  actor: Actor,
  { url, events }: { url: string; events: string[] },
  { auth, db, production, now = () => new Date() }: EndpointDeps,
): Promise<{ endpoint: EndpointRow; secret: string }> => {
  const orgId = await manager(actor, auth);
  const problem = checkWebhookUrl(url.trim(), { production });
  if (problem) throw new AppError("VALIDATION", problem);
  const chosen = events.filter((e) => (WEBHOOK_EVENTS as readonly string[]).includes(e));
  if (chosen.length === 0) throw new AppError("VALIDATION", "webhooks.errors.events");
  const secret = newSecret();
  const endpoint = await scopedRepo(db, webhookEndpoints, orgId).insert({
    url: url.trim(),
    secret,
    events: chosen,
    enabled: true,
    createdAt: now().toISOString(),
  });
  return { endpoint: row(endpoint), secret };
};

/**
 * Turns an endpoint on or off.
 * @param actor The caller.
 * @param id The endpoint.
 * @param enabled On or off.
 * @param deps Auth and database.
 */
export const setEndpointEnabled = async (
  actor: Actor,
  id: string,
  enabled: boolean,
  { auth, db }: EndpointDeps,
) => {
  if (!(await scopedRepo(db, webhookEndpoints, await manager(actor, auth)).update(id, { enabled })))
    throw new AppError("NOT_FOUND");
};

/**
 * Gives an endpoint a new secret.
 * @param actor The caller.
 * @param id The endpoint.
 * @param deps Auth and database.
 * @returns The new secret, shown this once.
 */
export const rotateSecret = async (
  actor: Actor,
  id: string,
  { auth, db }: EndpointDeps,
): Promise<string> => {
  const secret = newSecret();
  if (!(await scopedRepo(db, webhookEndpoints, await manager(actor, auth)).update(id, { secret })))
    throw new AppError("NOT_FOUND");
  return secret;
};

/**
 * Deletes an endpoint and its deliveries, so nothing more is sent to it.
 * @param actor The caller.
 * @param id The endpoint.
 * @param deps Auth and database.
 */
export const deleteEndpoint = async (
  actor: Actor,
  id: string,
  { auth, db }: EndpointDeps,
): Promise<void> => {
  const orgId = await manager(actor, auth);
  if (!(await scopedRepo(db, webhookEndpoints, orgId).remove(id))) throw new AppError("NOT_FOUND");
  const deliveries = scopedRepo(db, webhookDeliveries, orgId);
  let page = await deliveries.findMany({ where: { endpointId: id }, limit: 200 });
  while (page.items.length > 0) {
    await Promise.all(page.items.map((d) => deliveries.remove(d.id)));
    page = await deliveries.findMany({ where: { endpointId: id }, limit: 200 });
  }
};

/**
 * An endpoint's newest 50 deliveries.
 * @param actor The caller.
 * @param endpointId The endpoint.
 * @param deps Auth and database.
 */
export const listDeliveries = async (
  actor: Actor,
  endpointId: string,
  { auth, db }: EndpointDeps,
): Promise<WebhookDelivery[]> => {
  const deliveries = scopedRepo(db, webhookDeliveries, await manager(actor, auth));
  const all: WebhookDelivery[] = [];
  let after: string | undefined;
  for (let pages = 0; pages < 50; pages++) {
    const page = await deliveries.findMany({ where: { endpointId }, limit: 200, after });
    all.push(...page.items);
    if (!page.next) break;
    after = page.next;
  }
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50);
};

/**
 * Queues a delivery again, now.
 * @param actor The caller.
 * @param id The delivery.
 * @param deps Auth, database and clock.
 */
export const redeliver = async (
  actor: Actor,
  id: string,
  { auth, db, now = () => new Date() }: EndpointDeps,
) => {
  const deliveries = scopedRepo(db, webhookDeliveries, await manager(actor, auth));
  const delivery = await deliveries.findById(id);
  if (!delivery) throw new AppError("NOT_FOUND");
  // A delivery still waiting has its retries ahead: resending it would only restart them.
  if (delivery.status === "pending") throw new AppError("CONFLICT", "webhooks.errors.waiting");
  await deliveries.update(id, {
    status: "pending",
    attempts: 0,
    nextAttemptAt: now().toISOString(),
    lastStatus: null,
    lastError: null,
    lease: null,
  });
};

/** Test sends one endpoint may queue a minute. */
export const TEST_SENDS_PER_MINUTE = 5;

/**
 * Queues a `webhook.test` event for one endpoint.
 * @param actor The caller.
 * @param id The endpoint.
 * @param deps Auth, database and clock.
 */
export const sendTest = async (actor: Actor, id: string, { auth, db, now }: EndpointDeps) => {
  const orgId = await manager(actor, auth);
  const endpoint = await scopedRepo(db, webhookEndpoints, orgId).findById(id);
  if (!endpoint) throw new AppError("NOT_FOUND");
  // A cap, so the test button cannot turn the server into a flood source for any URL.
  const at = (now ?? (() => new Date()))();
  const since = new Date(at.getTime() - 60_000).toISOString();
  const recent = await scopedRepo(db, webhookDeliveries, orgId).findMany({
    where: { endpointId: id, event: "webhook.test" },
    sortBy: "createdAt",
    order: "desc",
    limit: TEST_SENDS_PER_MINUTE,
  });
  if (recent.items.filter((d) => d.createdAt >= since).length >= TEST_SENDS_PER_MINUTE)
    throw new AppError("RATE_LIMITED");
  await emit(orgId, "webhook.test", { endpointId: id }, { db, now, only: id });
};
