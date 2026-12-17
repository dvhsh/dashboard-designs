/**
 * @file auth.passkey.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The passkey plugin behind SIGN_IN: off answers 404; without a session only a live
 * enrol token may start a registration.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { issueEnrolment } from "@/lib/auth/passkeys";
import type { Db } from "@/lib/db/types";
import { testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const on = { password: true, passkey: true };

const options = (auth: Auth, context?: string): Promise<Response> =>
  auth.handler(
    new Request(
      `http://localhost:3000/api/auth/passkey/generate-register-options${context ? `?context=${context}` : ""}`,
    ),
  );

const withDb = async (signIn = on): Promise<{ auth: Auth; db: Db }> => {
  const db = await openTestDb();
  return { db, auth: testAuth({ signIn, mailDb: async () => db }) };
};

describe("passkey endpoints", () => {
  test("answer 404 when passkeys are off", async () => {
    const { auth } = await withDb({ password: true, passkey: false });
    expect((await options(auth)).status).toBe(404);
  });

  test("refuse a registration with no session and no valid token", async () => {
    const { auth } = await withDb();
    expect((await options(auth)).status).toBeGreaterThanOrEqual(400);
    expect((await options(auth, "made-up")).status).toBeGreaterThanOrEqual(400);
  });

  test("a live enrol token starts a registration for its user", async () => {
    const { auth, db } = await withDb();
    const { user } = await auth.api.createUser({
      body: { name: "Ann", email: "a@x.dev", role: "user" },
    });
    const token = await issueEnrolment(user.id, "signup", { db, auth });
    const res = await options(auth, token);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { name: string }; rp: { id: string } };
    expect(body.user.name).toBe("a@x.dev");
    expect(body.rp.id).toBe("localhost");
  });
});
