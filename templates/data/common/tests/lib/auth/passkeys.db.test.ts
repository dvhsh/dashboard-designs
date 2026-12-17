/**
 * @file passkeys.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Enrol tokens (one time, expiring) and managing your own passkeys, with the
 * last-method guard.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { ENROL_TTL_MS, LAST_METHOD } from "@/constants/auth";
import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import {
  canRemove,
  consumeEnrolment,
  issueEnrolment,
  listPasskeys,
  removePasskey,
  renamePasskey,
  resolveEnrolment,
} from "@/lib/auth/passkeys";
import { listAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T00:00:00Z");
const now = () => T0;

let auth: Auth;
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
  auth = testAuth({
    signIn: { password: true, passkey: true, magicLink: false, totp: false },
    mailDb: async () => db,
  });
});

const makeUser = async (
  email: string,
  password?: string,
): Promise<Extract<Actor, { kind: "user" }>> => {
  const { user } = await auth.api.createUser({
    body: { name: "Ann", email, ...(password ? { password } : {}), role: "user" },
  });
  return { kind: "user", id: user.id, role: "user" };
};

const addKey = async (userId: string, name = "Laptop"): Promise<string> => {
  const ctx = await auth.$context;
  const row = await ctx.adapter.create<{ id: string }>({
    model: "passkey",
    data: {
      name,
      userId,
      credentialID: `cred-${Math.random()}`,
      publicKey: "pk",
      counter: 0,
      deviceType: "multiDevice",
      backedUp: true,
      transports: "internal",
      createdAt: T0,
    },
  });
  return row.id;
};

const code = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return "ok";
  } catch (error) {
    return error instanceof AppError ? error.code : String(error);
  }
};

describe("enrol tokens", () => {
  test("a fresh token resolves to its user", async () => {
    const user = await makeUser("a@x.dev");
    const token = await issueEnrolment(user.id, "signup", { db, auth, now });
    const resolved = await resolveEnrolment(token, { db, auth, now });
    expect(resolved.id).toBe(user.id);
    expect(resolved.name).toBe("a@x.dev");
  });

  test("a token works once", async () => {
    const user = await makeUser("a@x.dev");
    const token = await issueEnrolment(user.id, "signup", { db, auth, now });
    expect(await consumeEnrolment(token, { db, auth, now })).toBe(user.id);
    expect(await code(consumeEnrolment(token, { db, auth, now }))).toBe("FORBIDDEN");
    expect(await code(resolveEnrolment(token, { db, auth, now }))).toBe("FORBIDDEN");
  });

  test("an expired, unknown or empty token is refused", async () => {
    const user = await makeUser("a@x.dev");
    const token = await issueEnrolment(user.id, "signup", { db, auth, now });
    const later = () => new Date(T0.getTime() + ENROL_TTL_MS + 1);
    expect(await code(resolveEnrolment(token, { db, auth, now: later }))).toBe("FORBIDDEN");
    expect(await code(resolveEnrolment("nope", { db, auth, now }))).toBe("FORBIDDEN");
    expect(await code(resolveEnrolment("", { db, auth, now }))).toBe("FORBIDDEN");
  });
});

describe("managing passkeys", () => {
  test("lists, renames and removes only your own", async () => {
    const ann = await makeUser("a@x.dev", "correct horse battery");
    const bob = await makeUser("b@x.dev", "correct horse battery");
    const mine = await addKey(ann.id);
    const theirs = await addKey(bob.id);
    expect((await listPasskeys(ann, { db, auth })).map((p) => p.id)).toEqual([mine]);
    await renamePasskey(ann, mine, "Phone", { db, auth });
    expect((await listPasskeys(ann, { db, auth }))[0]?.name).toBe("Phone");
    expect(await code(renamePasskey(ann, theirs, "x", { db, auth }))).toBe("NOT_FOUND");
    expect(await code(removePasskey(ann, theirs, { db, auth }))).toBe("NOT_FOUND");
    await removePasskey(ann, mine, { db, auth });
    expect(await listPasskeys(ann, { db, auth })).toEqual([]);
    const actions = (await listAudit(db, {})).items.map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(["passkey.rename", "passkey.remove"]));
  });

  test("the last passkey of an account with no password cannot be removed", async () => {
    const ann = await makeUser("a@x.dev");
    const only = await addKey(ann.id);
    const err = await removePasskey(ann, only, { db, auth }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe("CONFLICT");
    expect((err as AppError).message).toBe(LAST_METHOD);
    const second = await addKey(ann.id, "Phone");
    await removePasskey(ann, only, { db, auth });
    expect((await listPasskeys(ann, { db, auth })).map((p) => p.id)).toEqual([second]);
  });

  test("two removes at once still leave a password-less account one passkey", async () => {
    const ann = await makeUser("a@x.dev");
    const one = await addKey(ann.id);
    const two = await addKey(ann.id, "Phone");
    await Promise.allSettled([
      removePasskey(ann, one, { db, auth }),
      removePasskey(ann, two, { db, auth }),
    ]);
    expect(await listPasskeys(ann, { db, auth })).toHaveLength(1);
  });

  test("canRemove", () => {
    expect(canRemove(1, false)).toBe(false);
    expect(canRemove(2, false)).toBe(true);
    expect(canRemove(1, true)).toBe(true);
  });
});
