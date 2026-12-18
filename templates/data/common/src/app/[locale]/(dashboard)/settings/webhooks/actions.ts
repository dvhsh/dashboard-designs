/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Webhook settings actions for the active workspace's owners and admins.
 * @whererun [SERVER]
 */

"use server";

import { headers } from "next/headers";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { reportError } from "@/lib/observability/report-error";
import {
  createEndpoint,
  deleteEndpoint,
  redeliver,
  rotateSecret,
  sendTest,
  setEndpointEnabled,
} from "@/lib/webhooks/endpoints";
import type { WebhookState } from "@/lib/webhooks/state";

const run = async (
  work: (actor: never, deps: never) => Promise<unknown>,
): Promise<WebhookState> => {
  const auth = await getAuth();
  const actor = await actorFrom(await headers(), auth);
  if (!actor) return { error: "errors.UNAUTHORIZED" };
  try {
    const result = await work(
      actor as never,
      { auth, db: await getDb(), production: env.NODE_ENV === "production" } as never,
    );
    return { ok: true, secret: typeof result === "string" ? result : undefined };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    reportError("error", error, { area: "webhooks" });
    return { error: "webhooks.errors.failed" };
  }
};

/** Adds an endpoint; answers its secret once. */
export const createEndpointAction = async (
  _: WebhookState,
  form: FormData,
): Promise<WebhookState> =>
  run(async (actor, deps) => {
    const made = await createEndpoint(
      actor,
      { url: String(form.get("url") ?? ""), events: form.getAll("events").map(String) },
      deps,
    );
    return made.secret;
  });

/** Turns an endpoint on or off. */
export const setEnabledAction = async (id: string, enabled: boolean) =>
  run((actor, deps) => setEndpointEnabled(actor, id, enabled, deps));

/** New secret, answered once. */
export const rotateSecretAction = async (id: string) =>
  run((actor, deps) => rotateSecret(actor, id, deps));

/** Deletes an endpoint. */
export const deleteEndpointAction = async (id: string) =>
  run((actor, deps) => deleteEndpoint(actor, id, deps));

/** Queues a test event. */
export const sendTestAction = async (id: string) => run((actor, deps) => sendTest(actor, id, deps));

/** Queues a delivery again. */
export const redeliverAction = async (id: string) =>
  run((actor, deps) => redeliver(actor, id, deps));
