/**
 * @file forms.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The default pages' form handlers: sign-in, register, password, name, sessions, keys.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import {
  changePasswordForm,
  type FormDeps,
  listKeys,
  listSessions,
  registerForm,
  renameForm,
  revokeSession,
  signInForm,
} from "@/lib/auth/forms";
import { createInvite } from "@/lib/auth/invites";
import { createServiceKey } from "@/lib/auth/keys";
import type { Db } from "@/lib/db/types";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const password = "correct horse battery";
const form = (fields: Record<string, string>): FormData => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

let auth: Auth;
let db: Db;
let deps: FormDeps;
beforeEach(async () => {
  auth = testAuth();
  db = await openTestDb();
  deps = { auth, db, headers: new Headers({ "x-real-ip": "1.2.3.4" }) };
});

describe("signInForm", () => {
  test("signs in; a wrong password and an unknown email get the same message", async () => {
    await signUp(auth, "a@x.dev");
    expect(await signInForm(form({ email: "A@x.dev", password }), deps)).toEqual({ ok: true });
    const wrong = await signInForm(form({ email: "a@x.dev", password: "nope-nope" }), deps);
    const unknown = await signInForm(form({ email: "z@x.dev", password }), deps);
    expect(wrong.error).toBe("Wrong email or password.");
    expect(unknown.error).toBe(wrong.error);
    expect(unknown.values).toEqual({ email: "z@x.dev" });
  });

  test("bad input names the field and never echoes the password", async () => {
    const state = await signInForm(form({ email: "nope", password: "" }), deps);
    expect(Object.keys(state.fields ?? {}).sort()).toEqual(["email", "password"]);
    const wrong = await signInForm(form({ email: "z@x.dev", password: "secret-123" }), deps);
    expect(JSON.stringify(wrong)).not.toContain("secret-123");
  });

  test("the eleventh try in a minute from one IP is refused", async () => {
    const limited = { ...deps, limiter: createRateLimiter({ kv: memoryKv() }) };
    for (let i = 0; i < 10; i++) await signInForm(form({ email: "z@x.dev", password }), limited);
    expect((await signInForm(form({ email: "z@x.dev", password }), limited)).error).toMatch(
      /Too many tries/,
    );
  });
});

describe("registerForm", () => {
  test("the first account registers; the next needs an invite", async () => {
    const fields = { name: "A", email: "a@x.dev", password };
    expect(await registerForm(form(fields), deps)).toEqual({ ok: true });
    const closed = await registerForm(form({ ...fields, email: "b@x.dev" }), deps);
    expect(closed.error).toBe("Sign-up is by invite only.");
  });

  test("an invite token registers and a short password is refused", async () => {
    await registerForm(form({ name: "A", email: "a@x.dev", password }), deps);
    const admin = { kind: "user" as const, id: "x", role: "admin" };
    const { token } = await createInvite(admin, { role: "user" }, { db });
    const short = await registerForm(
      form({ name: "B", email: "b@x.dev", password: "short", token }),
      deps,
    );
    expect(short.fields?.password).toMatch(/at least 8/);
    expect(
      await registerForm(form({ name: "B", email: "b@x.dev", password, token }), deps),
    ).toEqual({ ok: true });
  });
});

describe("registerForm sign-in", () => {
  test("an account made but not signed in sends the user to sign in, not to an error", async () => {
    vi.spyOn(auth.api, "signInEmail").mockRejectedValueOnce(new Error("kv down"));
    const state = await registerForm(form({ name: "A", email: "a@x.dev", password }), deps);
    expect(state).toEqual({ ok: true, signIn: true });
  });
});

describe("signed out", () => {
  test("rename and password change say the session ended instead of throwing", async () => {
    const ended = "Your session ended. Sign in again.";
    expect((await renameForm(form({ name: "Ada" }), deps)).error).toBe(ended);
    expect(
      (
        await changePasswordForm(
          form({ currentPassword: password, newPassword: "new password 1" }),
          deps,
        )
      ).error,
    ).toBe(ended);
  });
});

describe("account", () => {
  let signedIn: FormDeps;
  beforeEach(async () => {
    const { headers } = await signUp(auth, "a@x.dev");
    signedIn = { ...deps, headers };
  });

  test("changing the password needs the old one and signs out other sessions", async () => {
    const other = await signUp(auth, "b@x.dev");
    const second = await auth.api.signInEmail({
      body: { email: "a@x.dev", password },
      returnHeaders: true,
    });
    const secondCookie = new Headers({
      cookie: second.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    });
    const wrong = await changePasswordForm(
      form({ currentPassword: "nope-nope", newPassword: "new password 1" }),
      signedIn,
    );
    expect(wrong.fields?.currentPassword).toBeDefined();
    expect(
      await changePasswordForm(
        form({ currentPassword: password, newPassword: "new password 1" }),
        signedIn,
      ),
    ).toEqual({ ok: true });
    expect(await auth.api.getSession({ headers: secondCookie })).toBeNull();
    expect(await auth.api.getSession({ headers: other.headers })).not.toBeNull();
  });

  test("renaming trims and refuses an empty name", async () => {
    expect((await renameForm(form({ name: "  " }), signedIn)).fields?.name).toBeDefined();
    expect(await renameForm(form({ name: " Ada " }), signedIn)).toEqual({
      ok: true,
      values: { name: "Ada" },
    });
  });

  test("sessions list the current one first, without tokens, and revoke others only", async () => {
    await auth.api.signInEmail({ body: { email: "a@x.dev", password } });
    const rows = await listSessions(signedIn);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.current).toBe(true);
    expect(JSON.stringify(rows)).not.toMatch(/token/i);
    await expect(revokeSession(rows[0]?.id ?? "", signedIn)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await revokeSession(rows[1]?.id ?? "", signedIn);
    expect(await listSessions(signedIn)).toHaveLength(1);
  });

  test("another user's session id cannot be revoked", async () => {
    const other = await signUp(auth, "b@x.dev");
    const [theirs] = await listSessions({ auth, headers: other.headers });
    await expect(revokeSession(theirs?.id ?? "", signedIn)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  test("keys list shows the start, never the secret", async () => {
    const session = await auth.api.getSession({ headers: signedIn.headers });
    const created = await createServiceKey(
      { kind: "user", id: session?.user.id ?? "", role: "user" },
      { name: "ci", permissions: ["apiKey:read"] },
      { auth, db },
    );
    const rows = await listKeys(signedIn);
    expect(rows).toMatchObject([{ id: created.id, name: "ci", enabled: true }]);
    expect(JSON.stringify(rows)).not.toContain(created.key);
  });
});
