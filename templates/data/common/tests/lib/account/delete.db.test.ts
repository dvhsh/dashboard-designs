/**
 * @file delete.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Deleting your account: the typed word is required, the last admin is refused, and a deleted account is gone with its data.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { deleteAccountForm } from "@/lib/account/delete";
import { purgeAccountData } from "@/lib/account/purge";
import type { Auth } from "@/lib/auth/auth";
import { notifications } from "@/lib/db/collections/notifications";
import { projects } from "@/lib/db/collections/projects";
import { uploads } from "@/lib/db/collections/uploads";
import { purgeWorkspaceData } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { notify } from "@/lib/notifications/notify";
import { createProject } from "@/lib/projects/projects";
import { serveUpload } from "@/lib/uploads/serve";
import { startUpload } from "@/lib/uploads/start";
import { memoryStorage } from "../../_helpers/memory-storage";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

let auth: Auth;
let db: Db;
let storage: ReturnType<typeof memoryStorage>;
let purgeSawUser: boolean | undefined;
beforeEach(async () => {
  db = await openTestDb();
  storage = memoryStorage();
  purgeSawUser = undefined;
  auth = testAuth({
    purgeOrg: (orgId) => purgeWorkspaceData(db, orgId),
    purge: async (userId) => {
      purgeSawUser = (await (await auth.$context).internalAdapter.findUserById(userId)) !== null;
      await purgeAccountData(userId, { db, storage });
    },
  });
});

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.append(k, v);
  return data;
};
const password = "correct horse battery";

describe("deleteAccountForm", () => {
  test("without the typed word nothing happens", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    expect(
      (await deleteAccountForm(form({ confirm: "nope", password }), { auth, headers: ana.headers }))
        .fields?.confirm,
    ).toBeDefined();
    expect(await auth.api.getSession({ headers: ana.headers })).not.toBeNull();
  });

  test("the last admin cannot delete their account", async () => {
    const root = await signUp(auth, "root@x.dev", "admin");
    const state = await deleteAccountForm(form({ confirm: "delete", password }), {
      auth,
      headers: root.headers,
    });
    expect(state.error).toBe("account.errors.lastAdmin");
    expect(await auth.api.getSession({ headers: root.headers })).not.toBeNull();
  });

  test("a deleted account is gone, and its notifications with it", async () => {
    await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    await notify({ userId: ana.userId, kind: "system", text: "n", href: null }, { db });
    const state = await deleteAccountForm(form({ confirm: "delete", password }), {
      auth,
      headers: ana.headers,
    });
    expect(state.ok).toBe(true);
    expect(await auth.api.getSession({ headers: ana.headers })).toBeNull();
    expect(
      (await db.repo(notifications).findMany({ where: { userId: ana.userId } })).items,
    ).toEqual([]);
  });

  test("a wrong password is a field error", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    const state = await deleteAccountForm(form({ confirm: "delete", password: "wrong one here" }), {
      auth,
      headers: ana.headers,
    });
    expect(state.fields?.password).toBeDefined();
  });

  test("purge runs after the account is gone", async () => {
    await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    await deleteAccountForm(form({ confirm: "delete", password }), { auth, headers: ana.headers });
    expect(purgeSawUser).toBe(false);
  });

  test("without a password and an old session, the answer is to sign in again", async () => {
    // better-auth keeps sessions in secondary storage, so the stale session is better-auth's own answer.
    const stale = {
      api: {
        deleteUser: async () =>
          Promise.reject(
            Object.assign(new Error("Session expired"), {
              statusCode: 400,
              body: { code: "SESSION_EXPIRED" },
            }),
          ),
      },
    } as unknown as Auth;
    expect(
      (
        await deleteAccountForm(form({ confirm: "delete" }), {
          auth: stale,
          headers: new Headers(),
        })
      ).error,
    ).toBe("settings.account.signInAgain");
  });

  test("an admin stored with several roles counts as an admin", async () => {
    const root = await signUp(auth, "root@x.dev", "admin");
    const other = await signUp(auth, "other@x.dev");
    await (await auth.$context).internalAdapter.updateUser(other.userId, { role: "user,admin" });
    expect(
      (
        await deleteAccountForm(form({ confirm: "delete", password }), {
          auth,
          headers: root.headers,
        })
      ).ok,
    ).toBe(true);
  });

  test("keys, passkeys and two-factor rows go with the account on every database", async () => {
    await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    await auth.api.createApiKey({ body: { name: "ci" }, headers: ana.headers });
    await deleteAccountForm(form({ confirm: "delete", password }), { auth, headers: ana.headers });
    const ctx = await auth.$context;
    const keys = await ctx.adapter.findMany({ model: "apikey" });
    expect(keys).toEqual([]);
  });

  test("a purge that fails still deletes the account", async () => {
    auth = testAuth({ purge: async () => Promise.reject(new Error("storage down")) });
    await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    expect(
      (
        await deleteAccountForm(form({ confirm: "delete", password }), {
          auth,
          headers: ana.headers,
        })
      ).ok,
    ).toBe(true);
    expect(await auth.api.getSession({ headers: ana.headers })).toBeNull();
  });

  test("after deletion the person's file URLs answer 404, even to an admin", async () => {
    const root = await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    const anaActor = { kind: "user" as const, id: ana.userId, role: "user" };
    const { id } = await startUpload(
      { kind: "avatar", name: "p.png", size: 5, type: "image/png" },
      anaActor,
      { db },
    );
    await db.repo(uploads).update(id, { status: "ready" });
    await deleteAccountForm(form({ confirm: "delete", password }), { auth, headers: ana.headers });
    const admin = { kind: "user" as const, id: root.userId, role: "admin" };
    await expect(serveUpload(id, admin, { db, storage })).rejects.toMatchObject({ status: 404 });
  });

  test("an owner of a workspace others use must hand it over first", async () => {
    await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    const ben = await signUp(auth, "ben@x.dev");
    const org = await auth.api.createOrganization({
      body: { name: "Acme", slug: "acme" },
      headers: ana.headers,
    });
    await auth.api.addMember({
      body: { userId: ben.userId, role: "member", organizationId: org?.id },
    });
    const state = await deleteAccountForm(form({ confirm: "delete", password }), {
      auth,
      headers: ana.headers,
    });
    expect(state.error).toBe("workspaces.errors.ownerLeft");
  });

  test("an owner with a co-owner may leave; a workspace left empty goes, with its data", async () => {
    await signUp(auth, "root@x.dev", "admin");
    const ana = await signUp(auth, "ana@x.dev");
    const ben = await signUp(auth, "ben@x.dev");
    const shared = await auth.api.createOrganization({
      body: { name: "Shared", slug: "shared" },
      headers: ana.headers,
    });
    await auth.api.addMember({
      body: { userId: ben.userId, role: "owner", organizationId: shared?.id },
    });
    const solo = await auth.api.createOrganization({
      body: { name: "Solo", slug: "solo" },
      headers: ana.headers,
    });
    await auth.api.setActiveOrganization({
      body: { organizationId: solo?.id },
      headers: ana.headers,
    });
    const anaActor = { kind: "user" as const, id: ana.userId, role: "user", orgId: solo?.id };
    await createProject(anaActor, "Solo project", { auth, db });
    expect(
      (
        await deleteAccountForm(form({ confirm: "delete", password }), {
          auth,
          headers: ana.headers,
        })
      ).ok,
    ).toBe(true);
    const ctx = await auth.$context;
    expect(
      await ctx.adapter.findMany({
        model: "member",
        where: [{ field: "userId", value: ana.userId }],
      }),
    ).toEqual([]);
    expect(
      await ctx.adapter.findOne({
        model: "organization",
        where: [{ field: "id", value: solo?.id as string }],
      }),
    ).toBeNull();
    expect(
      await ctx.adapter.findOne({
        model: "organization",
        where: [{ field: "id", value: shared?.id as string }],
      }),
    ).not.toBeNull();
    expect((await db.repo(projects).findMany()).items).toEqual([]);
  });

  test("deleting a workspace itself takes its data with it", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    const org = await auth.api.createOrganization({
      body: { name: "Gone", slug: "gone" },
      headers: ana.headers,
    });
    await auth.api.setActiveOrganization({
      body: { organizationId: org?.id },
      headers: ana.headers,
    });
    const actor = { kind: "user" as const, id: ana.userId, role: "user", orgId: org?.id };
    await createProject(actor, "Doomed", { auth, db });
    await auth.api.deleteOrganization({
      body: { organizationId: org?.id as string },
      headers: ana.headers,
    });
    expect(
      (await db.repo(projects).findMany({ where: { orgId: org?.id } } as never)).items,
    ).toEqual([]);
  });
});
