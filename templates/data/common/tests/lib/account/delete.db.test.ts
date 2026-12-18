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
import type { Db } from "@/lib/db/types";
import { notify } from "@/lib/notifications/notify";
import { memoryStorage } from "../../_helpers/memory-storage";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

let auth: Auth;
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
  const storage = memoryStorage();
  auth = testAuth({ purge: (userId) => purgeAccountData(userId, { db, storage }) });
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
});
