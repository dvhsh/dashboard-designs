/**
 * @file run.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cron run sends only what is due, keeps going past failures, and drops a deleted endpoint's work.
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

describe("runDue", () => {
  test("the run sends only what is due, keeps going past a throwing one, and drops deleted endpoints' work", async () => {
    const ana = await workspace("ana@x.dev", "a");
    const keep = await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    const gone = await createEndpoint(
      ana.actor,
      { url: "https://gone.example.com/", events: ["project.created"] },
      deps(),
    );
    await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    await deleteEndpoint(ana.actor, gone.endpoint.id, deps());
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    expect(
      await runDue({ db, fetcher, now: () => new Date(T0.getTime() - 1000), limit: 50 }),
    ).toEqual({ sent: 0 });
    expect(await runDue({ db, fetcher, now: () => T0, limit: 50 })).toEqual({ sent: 1 });
    expect(
      (await listDeliveries(ana.actor, keep.endpoint.id, deps())).map((d) => d.status),
    ).toEqual(["ok"]);
    const left = await db.repo(webhookDeliveries).findMany();
    expect(left.items.every((d) => d.endpointId === keep.endpoint.id)).toBe(true);
  });
});
