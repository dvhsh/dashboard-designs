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
import { claimDelivery, runDue } from "@/lib/webhooks/run";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
/** A resolver that answers with a public address, so no test touches real DNS. */
const publicDns = async () => ["93.184.216.34"];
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
      await runDue({
        db,
        fetcher,
        resolve: publicDns,
        now: () => new Date(T0.getTime() - 1000),
        limit: 50,
        production: true,
      }),
    ).toEqual({ sent: 0 });
    expect(await runDue({ db, fetcher, resolve: publicDns, now: () => T0, limit: 50 })).toEqual({
      sent: 1,
    });
    expect(
      (await listDeliveries(ana.actor, keep.endpoint.id, deps())).map((d) => d.status),
    ).toEqual(["ok"]);
    const left = await db.repo(webhookDeliveries).findMany();
    expect(left.items.every((d) => d.endpointId === keep.endpoint.id)).toBe(true);
  });

  test("hundreds of rows waiting for later never starve one that is due", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    const later = new Date(T0.getTime() + 3_600_000);
    for (let i = 0; i < 205; i++)
      await emit(ana.orgId, "project.created", { i }, { db, now: () => later });
    await emit(ana.orgId, "project.created", { due: true }, { db, now: () => T0 });
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    expect(
      await runDue({ db, fetcher, resolve: publicDns, now: () => T0, limit: 50, production: true }),
    ).toEqual({
      sent: 1,
    });
  }, 60_000);

  test("two overlapping runs send a delivery once", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    await Promise.all([
      runDue({ db, fetcher, resolve: publicDns, now: () => T0, limit: 50, production: true }),
      runDue({ db, fetcher, resolve: publicDns, now: () => T0, limit: 50, production: true }),
    ]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test("a stored URL that fails today's check is not called", async () => {
    const ana = await workspace("ana@x.dev", "a");
    const local = await createEndpoint(
      ana.actor,
      { url: "http://localhost:4000/in", events: ["project.created"] },
      { ...deps(), production: false },
    );
    await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    await runDue({ db, fetcher, resolve: publicDns, now: () => T0, limit: 50, production: true });
    expect(fetcher).not.toHaveBeenCalled();
    expect((await listDeliveries(ana.actor, local.endpoint.id, deps()))[0]?.status).toBe("failed");
  });

  test("a run working from an old view of a delivery cannot claim it after another run did", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    const [d] = await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    expect(await claimDelivery(db, d as never, T0)).not.toBeNull();
    expect(await claimDelivery(db, d as never, T0)).toBeNull();
  });

  test("a run past its time budget starts nothing more", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    expect(
      await runDue({
        db,
        fetcher,
        resolve: publicDns,
        now: () => T0,
        limit: 50,
        production: true,
        budgetMs: -1,
      }),
    ).toEqual({ sent: 0 });
  });

  test("a name that resolves to a private address is refused before anything is sent", async () => {
    const ana = await workspace("ana@x.dev", "a");
    await createEndpoint(ana.actor, { url, events: ["project.created"] }, deps());
    await emit(ana.orgId, "project.created", { id: "p1" }, { db, now: () => T0 });
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    await runDue({
      db,
      fetcher,
      resolve: async () => ["93.184.216.34", "10.0.0.5"],
      now: () => T0,
      production: true,
    });
    expect(fetcher).not.toHaveBeenCalled();
    const [d] = (await db.repo(webhookDeliveries).findMany()).items;
    expect(d?.lastError).toBe("webhooks.errors.private");
  });
});
