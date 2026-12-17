/**
 * @file keys.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Service keys: scoped to their creator, usable as an actor, revocable, audited.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { createServiceKey, revokeServiceKey } from "@/lib/auth/keys";
import { actorFrom } from "@/lib/auth/session";
import { listAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

let auth: Auth;
let db: Db;
let user: Actor;
beforeEach(async () => {
  auth = testAuth();
  db = await openTestDb();
  const { userId } = await signUp(auth, "owner@x.dev");
  user = { kind: "user", id: userId, role: "user" };
});

describe("createServiceKey", () => {
  test("makes a prefixed key that acts with exactly its permissions", async () => {
    const created = await createServiceKey(
      user,
      { name: "ci", permissions: ["apiKey:read"] },
      { auth, db },
    );
    expect(created.key.startsWith("dk_")).toBe(true);
    const actor = await actorFrom(new Headers({ "x-api-key": created.key }), auth);
    expect(actor).toMatchObject({ kind: "apiKey", permissions: { apiKey: ["read"] } });
  });

  test("refuses permissions the creator does not hold", async () => {
    await expect(
      createServiceKey(user, { name: "x", permissions: ["audit:read"] }, { auth, db }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  test("a key cannot mint keys", async () => {
    const key: Actor = {
      kind: "apiKey",
      id: "k",
      userId: user.id ?? "",
      role: "user",
      permissions: { apiKey: ["create"] },
    };
    await expect(
      createServiceKey(key, { name: "x", permissions: [] }, { auth, db }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  test("records who made which key, never the secret", async () => {
    const created = await createServiceKey(
      user,
      { name: "ci", permissions: ["apiKey:read"] },
      { auth, db },
    );
    const { items } = await listAudit(db, { targetId: created.id });
    expect(items).toMatchObject([{ action: "apiKey.create", actorId: user.id }]);
    expect(JSON.stringify(items)).not.toContain(created.key);
  });
});

describe("revokeServiceKey", () => {
  test("a revoked key no longer acts, and the revoke is audited", async () => {
    const created = await createServiceKey(user, { name: "ci", permissions: [] }, { auth, db });
    await revokeServiceKey(user, created.id, { auth, db });
    expect(await actorFrom(new Headers({ "x-api-key": created.key }), auth)).toBeNull();
    const { items } = await listAudit(db, { targetId: created.id });
    expect(items.map((e) => e.action)).toEqual(["apiKey.revoke", "apiKey.create"]);
  });

  test("nobody revokes another user's key", async () => {
    const created = await createServiceKey(user, { name: "ci", permissions: [] }, { auth, db });
    const { userId } = await signUp(auth, "other@x.dev");
    const other: Actor = { kind: "user", id: userId, role: "user" };
    await expect(revokeServiceKey(other, created.id, { auth, db })).rejects.toThrow();
    expect(await actorFrom(new Headers({ "x-api-key": created.key }), auth)).not.toBeNull();
  });
});
