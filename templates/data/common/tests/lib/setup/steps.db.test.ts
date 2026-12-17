/**
 * @file steps.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Setup steps follow the data: an invite exists, a passkey or two-factor is on.
 *   Steps the sign-in methods or the role rule out are left out.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { SignInMethods } from "@/constants/auth";
import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { createInvite } from "@/lib/auth/invites";
import type { Db } from "@/lib/db/types";
import { stepsFor } from "@/lib/setup/steps";
import { testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const ON: SignInMethods = { password: true, passkey: true, magicLink: false, totp: "optional" };
const OFF: SignInMethods = { password: true, passkey: false, magicLink: false, totp: false };

let db: Db;
const admin: Extract<Actor, { kind: "user" }> = { kind: "user", id: "u1", role: "admin" };
const member: Extract<Actor, { kind: "user" }> = { kind: "user", id: "u2", role: "user" };
const auth = (signIn: SignInMethods): Auth => testAuth({ signIn, mailDb: async () => db });

beforeEach(async () => {
  db = await openTestDb();
});

const step = (steps: { id: string; done: boolean }[], id: string) => steps.find((s) => s.id === id);

describe("stepsFor", () => {
  test("invite is open until an invite exists", async () => {
    const deps = { db, auth: auth(OFF), totpOn: false };
    expect(step(await stepsFor(admin, deps), "invite")?.done).toBe(false);
    await createInvite(admin, { role: "user" }, { db });
    expect(step(await stepsFor(admin, deps), "invite")?.done).toBe(true);
  });

  test("members get no invite step", async () => {
    expect(step(await stepsFor(member, { db, auth: auth(OFF), totpOn: false }), "invite")).toBe(
      undefined,
    );
  });

  test("security only when passkeys or two-factor are on, done with two-factor", async () => {
    expect(step(await stepsFor(admin, { db, auth: auth(OFF), totpOn: false }), "security")).toBe(
      undefined,
    );
    const a = auth(ON);
    expect(step(await stepsFor(admin, { db, auth: a, totpOn: false }), "security")?.done).toBe(
      false,
    );
    expect(step(await stepsFor(admin, { db, auth: a, totpOn: true }), "security")?.done).toBe(true);
  });
});
