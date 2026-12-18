/**
 * @file auth.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The passkey and two-factor plugins behind SIGN_IN: off answers 404; without a session
 * only a live enrol token may start a registration; TOTP turns password sign-in into a challenge.
 * @whererun [SERVER]
 */

import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { SignInMethods } from "@/constants/auth";
import type { Auth } from "@/lib/auth/auth";
import { issueEnrolment } from "@/lib/auth/passkeys";
import { auditLog } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { type MemoryMailer, memoryMailer } from "@/lib/mail/memory";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

const on: SignInMethods = { password: true, passkey: true, magicLink: true, totp: "optional" };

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
    const { auth } = await withDb({ ...on, passkey: false });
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
    await expect(ctx.internalAdapter.createSession(user.id)).rejects.toThrow(
      "account.errors.confirmEmail",
    );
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
    const { auth } = await withDb({ ...on, password: false, totp: false });
    const signIn = await post(auth, "/sign-in/email", new Headers(), {
      email: "a@x.dev",
      password: "correct horse battery",
    });
    expect(signIn.status).toBeGreaterThanOrEqual(400);
    const reset = await post(auth, "/request-password-reset", new Headers(), { email: "a@x.dev" });
    expect(reset.status).toBe(404);
  });
});

const PASSWORD = "correct horse battery";

const call = (auth: Auth, path: string, headers: Headers, body?: unknown): Promise<Response> =>
  auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: { ...Object.fromEntries(headers), "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    }),
  );

/** The current code for an otpauth:// URI, as an authenticator app would show it. */
const codeFor = (uri: string): Promise<string> => {
  const secret = new TextDecoder().decode(
    base32.decode(new URL(uri).searchParams.get("secret") ?? ""),
  );
  return createOTP(secret).totp();
};

/** Sign up, turn TOTP on and confirm it; returns the backup codes. */
const withTotp = async (auth: Auth) => {
  const { headers, userId } = await signUp(auth, "t@x.dev");
  const enabled = (await (
    await call(auth, "/two-factor/enable", headers, { password: PASSWORD })
  ).json()) as {
    totpURI: string;
    backupCodes: string[];
  };
  const verified = await call(auth, "/two-factor/verify-totp", headers, {
    code: await codeFor(enabled.totpURI),
  });
  return { headers, userId, verified, ...enabled };
};

const signInPassword = (auth: Auth) =>
  call(auth, "/sign-in/email", new Headers(), { email: "t@x.dev", password: PASSWORD });

const cookieOf = (res: Response): Headers =>
  new Headers({
    cookie: res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  });

describe("two-factor", () => {
  test("answers 404 while totp is off", async () => {
    const { auth } = await withDb({ ...on, totp: false });
    const { headers } = await signUp(auth, "a@x.dev");
    expect((await call(auth, "/two-factor/enable", headers, { password: PASSWORD })).status).toBe(
      404,
    );
  });

  test("enable gives an otpauth URI and turns on only after a code is confirmed", async () => {
    const { auth, db } = await withDb();
    const { headers, userId } = await signUp(auth, "t@x.dev");
    const res = await call(auth, "/two-factor/enable", headers, { password: PASSWORD });
    const { totpURI, backupCodes } = (await res.json()) as {
      totpURI: string;
      backupCodes: string[];
    };
    expect(totpURI).toMatch(/^otpauth:\/\/totp\//);
    expect(backupCodes).toHaveLength(10);
    const ctx = await auth.$context;
    const enabled = async () =>
      ((await ctx.internalAdapter.findUserById(userId)) as { twoFactorEnabled?: boolean } | null)
        ?.twoFactorEnabled;
    expect(await enabled()).toBeFalsy();
    const ok = await call(auth, "/two-factor/verify-totp", headers, {
      code: await codeFor(totpURI),
    });
    expect(ok.status).toBe(200);
    expect(await enabled()).toBe(true);
    const page = await db.repo(auditLog).findMany({});
    expect(page.items.map((e) => e.action)).toContain("2fa.enable");
  });

  test("a password sign-in with TOTP on gets a challenge, not a session", async () => {
    const { auth } = await withDb();
    await withTotp(auth);
    const res = await signInPassword(auth);
    expect(await res.json()).toMatchObject({ twoFactorRedirect: true });
    const cookies = res.headers.getSetCookie().join();
    expect(cookies).not.toMatch(/session_token=[^;]/);
    expect(cookies).toMatch(/two_factor=/);
  });

  test("a backup code works once", async () => {
    const { auth } = await withDb();
    const { backupCodes } = await withTotp(auth);
    const first = await call(
      auth,
      "/two-factor/verify-backup-code",
      cookieOf(await signInPassword(auth)),
      {
        code: backupCodes[0],
      },
    );
    expect(first.status).toBe(200);
    const again = await call(
      auth,
      "/two-factor/verify-backup-code",
      cookieOf(await signInPassword(auth)),
      {
        code: backupCodes[0],
      },
    );
    expect(again.status).toBeGreaterThanOrEqual(400);
  });
});

describe("magic links", () => {
  /** Ask for a link server-side (as magicLinkForm does) and return its verify URL. */
  const linkFor = async (auth: Auth, mailer: MemoryMailer, email: string): Promise<string> => {
    await auth.api.signInMagicLink({
      body: { email, callbackURL: "/overview" },
      headers: new Headers(),
    });
    const url = /http:\/\/localhost:3000\/api\/auth\/magic-link\/verify\?\S+/.exec(
      mailer.sent.at(-1)?.text ?? "",
    )?.[0];
    if (!url) throw new Error("no magic link mailed");
    return url;
  };

  const magic = async (signIn = on) => {
    const db = await openTestDb();
    const mailer = memoryMailer();
    return { mailer, auth: testAuth({ signIn, mailer, mailDb: async () => db }) };
  };

  test("answer 404 while magic links are off", async () => {
    const { auth } = await magic({ ...on, magicLink: false });
    expect(
      (await call(auth, "/sign-in/magic-link", new Headers(), { email: "a@x.dev" })).status,
    ).toBe(404);
    const verify = await auth.handler(
      new Request("http://localhost:3000/api/auth/magic-link/verify?token=x"),
    );
    expect(verify.status).toBe(404);
  });

  test("the HTTP endpoint is closed: links are asked for through magicLinkForm only", async () => {
    const { auth, mailer } = await magic();
    await signUp(auth, "a@x.dev");
    const res = await call(auth, "/sign-in/magic-link", new Headers(), { email: "a@x.dev" });
    expect(res.status).toBe(404);
    expect(mailer.sent).toEqual([]);
  });

  test("a link signs in once; the second use fails", async () => {
    const { auth, mailer } = await magic();
    await signUp(auth, "a@x.dev");
    const url = await linkFor(auth, mailer, "a@x.dev");
    const first = await auth.handler(new Request(url));
    expect(first.headers.getSetCookie().join()).toMatch(/session_token=[^;]/);
    const again = await auth.handler(new Request(url));
    expect(again.headers.getSetCookie().join()).not.toMatch(/session_token=[^;]/);
  });

  test("a link for an account with TOTP on ends at the challenge, with no session", async () => {
    const { auth, mailer } = await magic();
    await withTotp(auth);
    const url = await linkFor(auth, mailer, "t@x.dev");
    const res = await auth.handler(new Request(url));
    const cookies = res.headers.getSetCookie().join();
    expect(cookies).not.toMatch(/session_token=[^;]/);
    expect(cookies).toMatch(/two_factor=/);
    expect(res.headers.get("location")).toMatch(/\/verify-2fa/);
  });
});

describe("two-factor review fixes", () => {
  const held = async () => {
    const db = await openTestDb();
    const mailer = memoryMailer();
    const auth = testAuth({
      signIn: { ...on, totp: "admins" },
      mailer,
      mailDb: async () => db,
    });
    return { auth, db, mailer };
  };

  test("an admin the policy holds cannot use better-auth's endpoints beyond setup", async () => {
    const { auth } = await held();
    const { headers } = await signUp(auth, "boss@x.dev", "admin");
    const other = await signUp(auth, "o@x.dev");
    const setRole = await call(auth, "/admin/set-role", headers, {
      userId: other.userId,
      role: "admin",
    });
    expect(setRole.status).toBe(403);
    const change = await call(auth, "/change-password", headers, {
      currentPassword: PASSWORD,
      newPassword: "another long password",
    });
    expect(change.status).toBe(403);
    // Setup itself and the session read stay open.
    const session = await auth.handler(
      new Request("http://localhost:3000/api/auth/get-session", { headers }),
    );
    expect(session.status).toBe(200);
    expect((await call(auth, "/two-factor/enable", headers, { password: PASSWORD })).status).toBe(
      200,
    );
  });

  test("a trusted device stays trusted across magic-link sign-ins", async () => {
    const { auth, mailer } = await held();
    const { totpURI } = await withTotp(auth);
    const challenged = cookieOf(await signInPassword(auth));
    const trusted = await call(auth, "/two-factor/verify-totp", challenged, {
      code: await codeFor(totpURI),
      trustDevice: true,
    });
    let trust =
      trusted.headers
        .getSetCookie()
        .find((c) => c.includes("trust_device="))
        ?.split(";")[0] ?? "";
    expect(trust).not.toBe("");
    for (let i = 0; i < 2; i++) {
      await auth.api.signInMagicLink({
        body: { email: "t@x.dev", callbackURL: "/overview" },
        headers: new Headers(),
      });
      const url =
        /http:\/\/localhost:3000\/api\/auth\/magic-link\/verify\?\S+/.exec(
          mailer.sent.at(-1)?.text ?? "",
        )?.[0] ?? "";
      const res = await auth.handler(new Request(url, { headers: { cookie: trust } }));
      const cookies = res.headers.getSetCookie();
      expect(cookies.join()).toMatch(/session_token=[^;]/);
      trust = cookies.find((c) => c.includes("trust_device="))?.split(";")[0] ?? trust;
    }
  });

  test("2fa.enable is audited despite a leftover challenge cookie, and not for a repeat verify", async () => {
    const { auth, db } = await held();
    const { headers } = await signUp(auth, "t@x.dev");
    const { totpURI } = (await (
      await call(auth, "/two-factor/enable", headers, { password: PASSWORD })
    ).json()) as {
      totpURI: string;
    };
    const stale = new Headers({
      cookie: `${headers.get("cookie")}; better-auth.two_factor=leftover`,
    });
    const done = await call(auth, "/two-factor/verify-totp", stale, {
      code: await codeFor(totpURI),
    });
    expect(done.status).toBe(200);
    const enables = async () =>
      (await db.repo(auditLog).findMany({})).items.filter((e) => e.action === "2fa.enable").length;
    expect(await enables()).toBe(1);
    await call(auth, "/two-factor/verify-totp", cookieOf(done), { code: await codeFor(totpURI) });
    expect(await enables()).toBe(1);
  });
});

describe("captcha on", () => {
  const send = (auth: Auth, path: string): Promise<Response> =>
    auth.handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "a@x.dev", password: "correct horse battery" }),
      }),
    );

  test("better-auth's own sign-in and reset endpoints answer 404: only the forms check the token", async () => {
    const db = await openTestDb();
    const auth = testAuth({ signIn: on, captcha: true, mailDb: async () => db });
    for (const path of ["/sign-in/email", "/request-password-reset", "/forget-password"])
      expect((await send(auth, path)).status, path).toBe(404);
  });

  test("captcha off leaves sign-in over HTTP as it was", async () => {
    const { auth } = await withDb();
    expect((await send(auth, "/sign-in/email")).status).not.toBe(404);
  });
});
