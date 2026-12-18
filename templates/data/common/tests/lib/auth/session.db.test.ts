/**
 * @file session.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description actorFrom (cookie, key, bad key), requireUser, requirePageUser and the TOTP policy.
 * @whererun [SERVER]
 */

import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { type SignInMethods, TOTP_REQUIRED } from "@/constants/auth";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom, requirePageUser, requireSetupUser, requireUser } from "@/lib/auth/session";
import { signUp, testAuth } from "../../_helpers/test-auth";

// Outside a request there is no locale; pages here are English.
vi.mock("next-intl/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next-intl/server")>()),
  getLocale: async () => "en",
}));

let auth: Auth;
beforeEach(() => {
  auth = testAuth();
});

const deps = (headers: Headers) => ({ headers: async () => headers, auth: async () => auth });

describe("actorFrom", () => {
  test("a session cookie is a user with their role", async () => {
    const { headers, userId } = await signUp(auth, "a@x.dev", "admin");
    expect(await actorFrom(headers, auth)).toEqual({
      kind: "user",
      id: userId,
      role: "admin",
      orgId: null,
    });
  });

  test("no cookie and no key is nobody", async () => {
    expect(await actorFrom(new Headers(), auth)).toBeNull();
  });

  test("an API key is the key, with its permissions", async () => {
    const { userId } = await signUp(auth, "b@x.dev");
    const created = await auth.api.createApiKey({
      body: { name: "ci", userId, permissions: { apiKey: ["read"] } },
    });
    const actor = await actorFrom(new Headers({ "x-api-key": created.key }), auth);
    expect(actor).toEqual({
      kind: "apiKey",
      id: created.id,
      userId,
      role: "user",
      permissions: { apiKey: ["read"] },
    });
  });

  test("a key keeps working past the plugin's default 10 uses a day", async () => {
    const { userId } = await signUp(auth, "many@x.dev");
    const { key } = await auth.api.createApiKey({ body: { userId } });
    for (let i = 0; i < 12; i++)
      expect(await actorFrom(new Headers({ "x-api-key": key }), auth)).not.toBeNull();
  });

  test("a banned owner's key is nobody", async () => {
    const { userId } = await signUp(auth, "banned@x.dev");
    const { key } = await auth.api.createApiKey({ body: { userId } });
    await (await auth.$context).internalAdapter.updateUser(userId, { banned: true });
    expect(await actorFrom(new Headers({ "x-api-key": key }), auth)).toBeNull();
  });

  test("a key carries its owner's current role", async () => {
    const { userId } = await signUp(auth, "role@x.dev", "admin");
    const { key } = await auth.api.createApiKey({ body: { userId } });
    await (await auth.$context).internalAdapter.updateUser(userId, { role: "user" });
    expect(await actorFrom(new Headers({ "x-api-key": key }), auth)).toMatchObject({
      role: "user",
    });
  });

  test("a bad key is nobody, even beside a valid cookie", async () => {
    const { headers } = await signUp(auth, "c@x.dev");
    headers.set("x-api-key", "dk_nope");
    expect(await actorFrom(headers, auth)).toBeNull();
  });
});

describe("requireUser", () => {
  test("returns the signed-in user", async () => {
    const { headers, userId } = await signUp(auth, "d@x.dev");
    expect((await requireUser(deps(headers))).id).toBe(userId);
  });

  test("throws UNAUTHORIZED when nobody is signed in", async () => {
    await expect(requireUser(deps(new Headers()))).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  test("refuses an API key: keys are not users", async () => {
    const { userId } = await signUp(auth, "e@x.dev");
    const { key } = await auth.api.createApiKey({ body: { userId } });
    await expect(requireUser(deps(new Headers({ "x-api-key": key })))).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});

describe("requirePageUser", () => {
  test("returns the signed-in user", async () => {
    const { headers, userId } = await signUp(auth, "f@x.dev");
    expect((await requirePageUser("/settings", deps(headers))).id).toBe(userId);
  });

  test("redirects to sign-in with a safe next path", async () => {
    await expect(requirePageUser("/settings?tab=keys", deps(new Headers()))).rejects.toMatchObject({
      digest: expect.stringContaining("/sign-in?next=%2Fsettings%3Ftab%3Dkeys"),
    });
    await expect(requirePageUser("//evil.example", deps(new Headers()))).rejects.toMatchObject({
      digest: expect.stringContaining("/sign-in?next=%2F;"),
    });
  });

  test("other failures are not turned into a redirect", async () => {
    const broken = {
      headers: async () => new Headers(),
      auth: async () => Promise.reject(new Error("db down")),
    };
    await expect(requirePageUser("/x", broken)).rejects.toThrow("db down");
  });
});

describe("TOTP policy", () => {
  const policy = (totp: SignInMethods["totp"]) =>
    testAuth({ signIn: { password: true, passkey: true, magicLink: true, totp } });
  const as = (a: Auth, headers: Headers) => ({ headers: async () => headers, auth: async () => a });

  const post = (a: Auth, path: string, headers: Headers, body: unknown) =>
    a.handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: "POST",
        headers: { ...Object.fromEntries(headers), "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );

  /** Turn TOTP on for the signed-in account; confirming starts a new session, returned here. */
  const enable = async (a: Auth, headers: Headers): Promise<Headers> => {
    const res = await post(a, "/two-factor/enable", headers, { password: "correct horse battery" });
    const { totpURI } = (await res.json()) as { totpURI: string };
    const secret = new TextDecoder().decode(
      base32.decode(new URL(totpURI).searchParams.get("secret") ?? ""),
    );
    const done = await post(a, "/two-factor/verify-totp", headers, {
      code: await createOTP(secret).totp(),
    });
    return new Headers({
      cookie: done.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    });
  };

  test("admins: an admin without TOTP is refused, a plain user is not", async () => {
    const a = policy("admins");
    const admin = await signUp(a, "admin@x.dev", "admin");
    await expect(requireUser(as(a, admin.headers))).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: TOTP_REQUIRED,
    });
    const user = await signUp(a, "user@x.dev");
    expect((await requireUser(as(a, user.headers))).id).toBe(user.userId);
  });

  test("required: pages go to /setup-2fa, which itself lets the account in", async () => {
    const a = policy("required");
    const { headers, userId } = await signUp(a, "a@x.dev");
    await expect(requirePageUser("/overview", as(a, headers))).rejects.toMatchObject({
      digest: expect.stringContaining("/setup-2fa"),
    });
    expect((await requireSetupUser(as(a, headers))).id).toBe(userId);
  });

  test("required: an API key of an account without TOTP is nobody", async () => {
    const a = policy("required");
    const { userId } = await signUp(a, "k@x.dev");
    const { key } = await a.api.createApiKey({ body: { userId } });
    expect(await actorFrom(new Headers({ "x-api-key": key }), a)).toBeNull();
  });

  test("required: TOTP cannot be turned off; once on, the account is let in", async () => {
    const a = policy("required");
    const signedUp = await signUp(a, "a@x.dev");
    const userId = signedUp.userId;
    const headers = await enable(a, signedUp.headers);
    expect((await requireUser(as(a, headers))).id).toBe(userId);
    const off = await post(a, "/two-factor/disable", headers, {
      password: "correct horse battery",
    });
    expect(off.status).toBe(403);
  });

  test("optional: TOTP can be turned off", async () => {
    const a = policy("optional");
    const headers = await enable(a, (await signUp(a, "a@x.dev")).headers);
    const off = await post(a, "/two-factor/disable", headers, {
      password: "correct horse battery",
    });
    expect(off.status).toBe(200);
  });
});
