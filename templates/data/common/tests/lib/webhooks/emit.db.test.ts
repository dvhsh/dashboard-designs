/**
 * @file emit.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description emit queues a delivery for each enabled, subscribed endpoint of that workspace only.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { webhookDeliveries } from "@/lib/db/collections/webhooks";
import type { Db } from "@/lib/db/types";
import { emit } from "@/lib/webhooks/emit";
import {
  createEndpoint,
  deleteEndpoint,
  listDeliveries,
  listEndpoints,
} from "@/lib/webhooks/endpoints";
import { runDue } from "@/lib/webhooks/run";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
let auth: Auth;
let db: Db;
beforeEach(async () => {
  auth = testAuth();
  db = await openTestDb();
});

const workspace = async (email: string, slug: string) => {
  const u = await signUp(auth, email);
  const org = await auth.api.createOrganization({ body: { name: slug, slug }, headers: u.headers });
  await auth.api.setActiveOrganization({ body: { organizationId: org?.id }, headers: u.headers });
  return { ...u, orgId: org?.id as string, actor: (await actorFrom(u.headers, auth)) as never };
};
const deps = () => ({ auth, db, production: true, now: () => T0 });
const url = "https://hooks.example.com/in";

describe("emit", () => {
  test("only enabled, subscribed endpoints of the workspace get a delivery", async () => {
    const ana = await workspace("ana@x.dev", "a");
    const ben = await workspace("ben@x.dev", "b");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    await createEndpoint(
      ana.actor,
      { url: "https://other.example.com/", events: ["webhook.test"] },
      deps(),
    );
    await createEndpoint(ben.actor, { url, events: ["project.created"] }, deps());
    const made = await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    expect(made).toHaveLength(1);
    expect(JSON.parse(made[0]?.body ?? "{}")).toMatchObject({
      type: "project.created",
      data: { id: "p1" },
    });
  });

  test("an oversized event is refused", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    await expect(
      emit(ana.orgId, "project.created", { big: "x".repeat(300_000) }, { db, now: () => T0 }),
    ).rejects.toMatchObject({
      code: "TOO_LARGE",
    });
  });
});
