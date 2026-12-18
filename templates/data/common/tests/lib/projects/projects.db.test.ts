/**
 * @file projects.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Projects belong to the active workspace: each workspace lists only its own, and switching switches the list.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import type { Db } from "@/lib/db/types";
import { createProject, listProjects } from "@/lib/projects/projects";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

let auth: Auth;
let db: Db;
beforeEach(async () => {
  auth = testAuth();
  db = await openTestDb();
});

test("each workspace sees only its own projects", async () => {
  const ana = await signUp(auth, "ana@x.dev");
  const a = await auth.api.createOrganization({
    body: { name: "A", slug: "a" },
    headers: ana.headers,
  });
  const b = await auth.api.createOrganization({
    body: { name: "B", slug: "b" },
    headers: ana.headers,
  });
  const actor = async () => (await actorFrom(ana.headers, auth)) as never;

  await auth.api.setActiveOrganization({ body: { organizationId: a?.id }, headers: ana.headers });
  await createProject(await actor(), "Alpha", { auth, db });
  await auth.api.setActiveOrganization({ body: { organizationId: b?.id }, headers: ana.headers });
  await createProject(await actor(), "Beta", { auth, db });

  expect((await listProjects(await actor(), { auth, db })).map((p) => p.name)).toEqual(["Beta"]);
  await auth.api.setActiveOrganization({ body: { organizationId: a?.id }, headers: ana.headers });
  expect((await listProjects(await actor(), { auth, db })).map((p) => p.name)).toEqual(["Alpha"]);
});

test("a failing webhook emit never fails the project it follows", async () => {
  const ana = await signUp(auth, "ana@x.dev");
  const a = await auth.api.createOrganization({
    body: { name: "A", slug: "a" },
    headers: ana.headers,
  });
  await auth.api.setActiveOrganization({ body: { organizationId: a?.id }, headers: ana.headers });
  const broken: Db = {
    ...db,
    repo: ((c: { name: string }) =>
      c.name === "webhook_endpoints"
        ? { ...db.repo(c as never), findMany: async () => Promise.reject(new Error("db hiccup")) }
        : db.repo(c as never)) as Db["repo"],
  };
  const made = await createProject((await actorFrom(ana.headers, auth)) as never, "Alpha", {
    auth,
    db: broken,
  });
  expect(made.name).toBe("Alpha");
});
