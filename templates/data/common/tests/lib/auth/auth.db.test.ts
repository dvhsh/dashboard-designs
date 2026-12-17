/**
 * @file auth.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The passkey plugin behind SIGN_IN: off answers 404; without a session only a live
 * enrol token may start a registration.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { issueEnrolment } from "@/lib/auth/passkeys";
import type { Db } from "@/lib/db/types";
import { signUp, testAuth } from "../../_helpers/test-auth";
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
    expect((await options(auth, "made-up")).status).toBe(403);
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

describe("review fixes", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const post = (auth: Auth, path: string, headers: Headers, body: unknown): Promise<Response> =>
    auth.handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: "POST",
        headers: { ...Object.fromEntries(headers), "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );

  test("better-auth's own passkey delete, update and list answer 404: the guarded actions are the only way", async () => {
    const { auth } = await withDb();
    const { headers } = await signUp(auth, "a@x.dev");
    expect((await post(auth, "/passkey/delete-passkey", headers, { id: "x" })).status).toBe(404);
    expect(
      (await post(auth, "/passkey/update-passkey", headers, { id: "x", name: "y" })).status,
    ).toBe(404);
    const list = await auth.handler(
      new Request("http://localhost:3000/api/auth/passkey/list-user-passkeys", { headers }),
    );
    expect(list.status).toBe(404);
  });

  test("with verification on, no session is made for an unconfirmed account, passkey or not", async () => {
    const { auth } = await withDb();
    const strict = testAuth({ requireVerification: true, mailDb: async () => (await withDb()).db });
    const { user } = await strict.api.createUser({
      body: { name: "A", email: "a@x.dev", role: "user" },
    });
    const ctx = await strict.$context;
    await expect(ctx.internalAdapter.createSession(user.id)).rejects.toThrow(/Confirm your email/);
    expect(auth).toBeDefined();
  });

  test("a signed-in passkey add needs a fresh session", async () => {
    const { auth } = await withDb();
    const { headers } = await signUp(auth, "a@x.dev");
    const fresh = await auth.handler(
      new Request("http://localhost:3000/api/auth/passkey/generate-register-options", { headers }),
    );
    expect(fresh.status).toBe(200);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const stale = await auth.handler(
      new Request("http://localhost:3000/api/auth/passkey/generate-register-options", { headers }),
    );
    expect(stale.status).toBe(403);
  });

  test("with passwords off, better-auth's password endpoints refuse", async () => {
    const { auth } = await withDb({ password: false, passkey: true });
    const signIn = await post(auth, "/sign-in/email", new Headers(), {
      email: "a@x.dev",
      password: "correct horse battery",
    });
    expect(signIn.status).toBeGreaterThanOrEqual(400);
    const reset = await post(auth, "/request-password-reset", new Headers(), { email: "a@x.dev" });
    expect(reset.status).toBe(404);
  });
});
