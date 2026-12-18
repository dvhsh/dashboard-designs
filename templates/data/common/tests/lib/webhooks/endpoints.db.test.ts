/**
 * @file endpoints.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Managing endpoints: owners and admins only, private URLs refused, and the secret shown once.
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
  redeliver,
  sendTest,
  TEST_SENDS_PER_MINUTE,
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

describe("endpoints", () => {
  test("the secret is shown once; lists never carry it", async () => {
    const ana = await workspace("ana@x.dev", "a");
    const made = await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    expect(made.secret).toMatch(/^whsec_/);
    expect(JSON.stringify(await listEndpoints(ana.actor, deps()))).not.toContain(made.secret);
  });

  test("a member cannot add an endpoint, and a private URL is refused", async () => {
    const ana = await workspace("ana@x.dev", "a");
    const ben = await signUp(auth, "ben@x.dev");
    await auth.api.addMember({
      body: { userId: ben.userId, role: "member", organizationId: ana.orgId },
    });
    await auth.api.setActiveOrganization({
      body: { organizationId: ana.orgId },
      headers: ben.headers,
    });
    const benActor = (await actorFrom(ben.headers, auth)) as never;
    await expect(
      createEndpoint(benActor, { url, events: ["project.created"] }, deps()),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      createEndpoint(
        ana.actor,
        { url: "https://169.254.169.254/", events: ["project.created"] },
        deps(),
      ),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  test("a waiting delivery cannot be resent (no endless retries)", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    const [d] = await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    await expect(redeliver(ana.actor, d?.id as string, deps())).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

test("test sends are capped per endpoint per minute", async () => {
  const ana = await workspace("ana@x.dev", "a");
  const { endpoint } = await createEndpoint(
    ana.actor,
    { url: "https://hooks.example.com/x", events: ["project.created"] },
    deps(),
  );
  for (let i = 0; i < TEST_SENDS_PER_MINUTE; i++) await sendTest(ana.actor, endpoint.id, deps());
  await expect(sendTest(ana.actor, endpoint.id, deps())).rejects.toMatchObject({
    code: "RATE_LIMITED",
  });
});
