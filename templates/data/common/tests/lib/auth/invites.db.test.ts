/**
 * @file invites.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Invites and registration: bootstrap admin, one-time hashed tokens, expiry, revoke.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import {
  checkInvite,
  createInvite,
  hashToken,
  listInvites,
  registerAccount,
  revokeInvite,
  signupMode,
} from "@/lib/auth/invites";
import { hasPassword, resolveEnrolment } from "@/lib/auth/passkeys";
import { listAudit } from "@/lib/db/collections/audit-log";
import { invites } from "@/lib/db/collections/invites";
import type { Db } from "@/lib/db/types";
import { listNotifications } from "@/lib/notifications/inbox";
import { testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const DAY = 24 * 60 * 60 * 1000;
const T0 = new Date("2026-12-17T00:00:00Z");
const password = "correct horse battery";

let auth: Auth;
let db: Db;
let admin: Actor;
beforeEach(async () => {
  auth = testAuth();
  db = await openTestDb();
});

const bootstrap = async (): Promise<Actor> => {
  const { userId } = await registerAccount(
    { name: "A", email: "admin@x.dev", password },
    { auth, db },
  );
  admin = { kind: "user", id: userId, role: "admin" };
  return admin;
};

describe("bootstrap", () => {
  test("the first account is admin; after it sign-up is invite only", async () => {
    expect(await signupMode({ auth, db })).toBe("bootstrap");
    const first = await registerAccount({ name: "A", email: "a@x.dev", password }, { auth, db });
    expect(first.role).toBe("admin");
    expect(await signupMode({ auth, db })).toBe("invite");
    await expect(
      registerAccount({ name: "B", email: "b@x.dev", password }, { auth, db }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  test("two racing first registrations make exactly one admin", async () => {
    const results = await Promise.allSettled([
      registerAccount({ name: "A", email: "a@x.dev", password }, { auth, db }),
      registerAccount({ name: "B", email: "b@x.dev", password }, { auth, db }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  test("open sign-up makes plain users", async () => {
    await bootstrap();
    const deps = { auth, db, openSignup: true };
    expect(await signupMode(deps)).toBe("open");
    const user = await registerAccount({ name: "B", email: "b@x.dev", password }, deps);
    expect(user.role).toBe("user");
  });
});

describe("invites", () => {
  beforeEach(bootstrap);

  test("an invite makes an account with its role, once", async () => {
    const { token } = await createInvite(admin, { role: "admin" }, { db });
    expect(await checkInvite(token, { db })).toMatchObject({ role: "admin" });
    const made = await registerAccount(
      { name: "B", email: "b@x.dev", password, token },
      { auth, db },
    );
    expect(made.role).toBe("admin");
    expect(await checkInvite(token, { db })).toBeNull();
    await expect(
      registerAccount({ name: "C", email: "c@x.dev", password, token }, { auth, db }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  test("redeeming an invite notifies the admin who made it", async () => {
    const { token } = await createInvite(admin, { role: "user" }, { db });
    await registerAccount({ name: "B", email: "b@x.dev", password, token }, { auth, db });
    const inbox = await listNotifications(admin, { db });
    expect(inbox.items.map((n) => [n.kind, n.text, n.href])).toEqual([
      ["invite", "notifications.text.inviteAccepted?email=b%40x.dev", "/settings"],
    ]);
  });

  test("a failing notification never breaks the sign-up it follows", async () => {
    const { token } = await createInvite(admin, { role: "user" }, { db });
    const broken: Db = {
      ...db,
      repo: ((c: { name: string }) => {
        const repo = db.repo(c as never);
        return c.name === "notifications"
          ? { ...repo, insert: async () => Promise.reject(new Error("db hiccup")) }
          : repo;
      }) as Db["repo"],
    };
    const made = await registerAccount(
      { name: "B", email: "b@x.dev", password, token },
      { auth, db: broken },
    );
    expect(made.role).toBe("user");
  });

  test("a token is stored only as its hash", async () => {
    const { id, token } = await createInvite(admin, { role: "user" }, { db });
    const stored = await db.repo(invites).findById(id);
    expect(JSON.stringify(stored)).not.toContain(token);
    expect(stored?.tokenHash).toBe(await hashToken(token));
  });

  test("two racing redemptions of one token make one account", async () => {
    const { token } = await createInvite(admin, { role: "user" }, { db });
    const results = await Promise.allSettled([
      registerAccount({ name: "B", email: "b@x.dev", password, token }, { auth, db }),
      registerAccount({ name: "C", email: "c@x.dev", password, token }, { auth, db }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  test("an expired invite does not work", async () => {
    const { token } = await createInvite(admin, { role: "user" }, { db, now: () => T0 });
    const later = { auth, db, now: () => new Date(T0.getTime() + 7 * DAY + 1) };
    expect(await checkInvite(token, later)).toBeNull();
    await expect(
      registerAccount({ name: "B", email: "b@x.dev", password, token }, later),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  test("an invite for one email refuses another", async () => {
    const { token } = await createInvite(admin, { role: "user", email: "B@x.dev" }, { db });
    await expect(
      registerAccount({ name: "C", email: "c@x.dev", password, token }, { auth, db }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const ok = await registerAccount(
      { name: "B", email: "b@x.dev", password, token },
      { auth, db },
    );
    expect(ok.role).toBe("user");
  });

  test("a failed account creation leaves the invite usable", async () => {
    const { token } = await createInvite(admin, { role: "user" }, { db });
    await expect(
      registerAccount({ name: "X", email: "admin@x.dev", password, token }, { auth, db }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await checkInvite(token, { db })).not.toBeNull();
  });

  test("a revoked invite does not work and leaves the pending list", async () => {
    const { id, token } = await createInvite(admin, { role: "user" }, { db });
    expect((await listInvites(admin, { db })).map((i) => i.id)).toEqual([id]);
    await revokeInvite(admin, id, { db });
    expect(await checkInvite(token, { db })).toBeNull();
    expect(await listInvites(admin, { db })).toEqual([]);
  });

  test("only admins invite, and nobody invites to a role that does not exist", async () => {
    const user: Actor = { kind: "user", id: "u", role: "user" };
    await expect(createInvite(user, { role: "user" }, { db })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(createInvite(admin, { role: "owner" }, { db })).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });

  test("creating, redeeming and revoking are audited without the token", async () => {
    const { id, token } = await createInvite(admin, { role: "user" }, { db });
    await registerAccount({ name: "B", email: "b@x.dev", password, token }, { auth, db });
    const second = await createInvite(admin, { role: "user" }, { db });
    await revokeInvite(admin, second.id, { db });
    const { items } = await listAudit(db, { targetType: "invite" });
    expect(items.map((e) => e.action).sort()).toEqual([
      "invite.create",
      "invite.create",
      "invite.redeem",
      "invite.revoke",
    ]);
    expect(JSON.stringify(items)).not.toContain(token);
    expect(items.some((e) => e.targetId === id)).toBe(true);
  });
});

describe("registration with passwords off", () => {
  const passkeyOnly = () =>
    testAuth({
      signIn: { password: false, passkey: true, magicLink: false, totp: false },
      mailDb: async () => db,
    });

  test("the first account is made with no password and an enrol token for it", async () => {
    const off = passkeyOnly();
    const made = await registerAccount({ name: "A", email: "a@x.dev" }, { auth: off, db });
    expect(made.role).toBe("admin");
    expect(await hasPassword(off, made.userId)).toBe(false);
    expect((await resolveEnrolment(made.enrol ?? "", { db, auth: off })).id).toBe(made.userId);
  });

  test("a password is still required when passwords are on", async () => {
    const err = await registerAccount({ name: "A", email: "a@x.dev" }, { auth, db }).catch(
      (e: unknown) => e,
    );
    expect((err as { code?: string }).code).toBe("VALIDATION");
  });

  test("passwords on: no enrol token", async () => {
    const made = await registerAccount({ name: "A", email: "a@x.dev", password }, { auth, db });
    expect(made.enrol).toBeUndefined();
  });
});
