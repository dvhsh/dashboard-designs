/**
 * @file forms.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The default pages' form handlers: sign-in, register, forgot and reset password,
 * password change, name, sessions, keys, and email verification.
 * @whererun [SERVER]
 */

import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RESET_SENT } from "@/constants/auth";
import type { Auth } from "@/lib/auth/auth";
import {
  changePasswordForm,
  confirmTotpForm,
  disableTotpForm,
  enableTotpForm,
  type FormDeps,
  forgotPasswordForm,
  listKeys,
  listSessions,
  lostPasskeyForm,
  magicLinkForm,
  regenerateBackupCodesForm,
  registerForm,
  renameForm,
  resetPasswordForm,
  revokeSession,
  signInForm,
  signOut,
  verifyTotpForm,
} from "@/lib/auth/forms";
import { createInvite } from "@/lib/auth/invites";
import { createServiceKey } from "@/lib/auth/keys";
import { resolveEnrolment } from "@/lib/auth/passkeys";
import type { Db } from "@/lib/db/types";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";
import { needsAcceptance } from "@/lib/legal/acceptance";
import { type MemoryMailer, memoryMailer } from "@/lib/mail/memory";
import { english } from "../../_helpers/i18n";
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
let mailer: MemoryMailer;
beforeEach(async () => {
  mailer = memoryMailer();
  auth = testAuth({ mailer });
  db = await openTestDb();
  deps = { auth, db, headers: new Headers({ "x-real-ip": "1.2.3.4" }), mailer, minResponseMs: 0 };
});

/** The token in the last reset email's link. */
const mailedToken = (): string => {
  const text = mailer.sent.at(-1)?.text ?? "";
  const m = /reset-password\?token=([\w%-]+)/.exec(text);
  if (!m) throw new Error("no reset link mailed");
  return decodeURIComponent(m[1] as string);
};

describe("signInForm", () => {
  test("signs in; a wrong password and an unknown email get the same message", async () => {
    await signUp(auth, "a@x.dev");
    expect(await signInForm(form({ email: "A@x.dev", password }), deps)).toEqual({ ok: true });
    const wrong = await signInForm(form({ email: "a@x.dev", password: "nope-nope" }), deps);
    const unknown = await signInForm(form({ email: "z@x.dev", password }), deps);
    expect(wrong.error).toBe("account.errors.wrong");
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
    expect(
      english()((await signInForm(form({ email: "z@x.dev", password }), limited)).error),
    ).toMatch(/Too many tries/);
  });
});

describe("registerForm", () => {
  test("in legal mode the age and terms box is required, and the acceptance is recorded", async () => {
    const legal = { ...deps, legal: { version: "2026-01-01", minAge: 13 } };
    const fields = { name: "A", email: "a@x.dev", password };
    expect((await registerForm(form(fields), legal)).fields?.acceptLegal).toBe(
      "account.errors.acceptLegal",
    );
    expect(await registerForm(form({ ...fields, acceptLegal: "on" }), legal)).toEqual({ ok: true });
    const ctx = await auth.$context;
    const user = await ctx.internalAdapter.findUserByEmail("a@x.dev");
    expect(await needsAcceptance(user?.user.id as string, { db, version: "2026-01-01" })).toBe(
      false,
    );
  });

  test("the first account registers; the next needs an invite", async () => {
    const fields = { name: "A", email: "a@x.dev", password };
    expect(await registerForm(form(fields), deps)).toEqual({ ok: true });
    const closed = await registerForm(form({ ...fields, email: "b@x.dev" }), deps);
    expect(closed.error).toBe("account.errors.inviteOnly");
  });

  test("an invite token registers and a short password is refused", async () => {
    await registerForm(form({ name: "A", email: "a@x.dev", password }), deps);
    const admin = { kind: "user" as const, id: "x", role: "admin" };
    const { token } = await createInvite(admin, { role: "user" }, { db });
    const short = await registerForm(
      form({ name: "B", email: "b@x.dev", password: "short", token }),
      deps,
    );
    expect(english()(short.fields?.password ?? "")).toMatch(/at least 8/);
    expect(
      await registerForm(form({ name: "B", email: "b@x.dev", password, token }), deps),
    ).toEqual({ ok: true });
  });

  test("with passwords off, registers with no password and hands back an enrol token", async () => {
    const passkeyOnly = {
      ...deps,
      auth: testAuth({
        signIn: { password: false, passkey: true, magicLink: false, totp: false },
        mailDb: async () => db,
      }),
    };
    const done = await registerForm(form({ name: "A", email: "a@x.dev" }), passkeyOnly);
    expect(done.ok).toBe(true);
    expect(done.enrol).toMatch(/^[\w-]{43}$/);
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
    const ended = "errors.UNAUTHORIZED";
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

  test("signing out ends this session and keeps the others", async () => {
    const second = await signUp(auth, "b@x.dev");
    await signOut(signedIn);
    expect(await auth.api.getSession({ headers: signedIn.headers })).toBeNull();
    expect(await auth.api.getSession({ headers: second.headers })).not.toBeNull();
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

describe("forgotPasswordForm and resetPasswordForm", () => {
  test("an account and an unknown email get the same answer; only the account gets mail", async () => {
    await signUp(auth, "a@x.dev");
    expect(await forgotPasswordForm(form({ email: "A@x.dev" }), deps)).toEqual({ ok: true });
    expect(await forgotPasswordForm(form({ email: "nobody@x.dev" }), deps)).toEqual({ ok: true });
    expect(mailer.sent.map((m) => m.to)).toEqual(["a@x.dev"]);
    expect(mailer.sent[0]?.subject).toBe("Reset your password");
    expect(english()(RESET_SENT)).toMatch(/If that email has an account/);
  });

  test("the mailed link sets a new password, signs out every session, and sends a notice", async () => {
    const { headers } = await signUp(auth, "a@x.dev");
    await forgotPasswordForm(form({ email: "a@x.dev" }), deps);
    const token = mailedToken();
    expect(await resetPasswordForm(form({ token, newPassword: "brand new pass" }), deps)).toEqual({
      ok: true,
    });
    expect(await auth.api.getSession({ headers })).toBeNull();
    expect(mailer.sent.at(-1)?.subject).toBe("Your password was changed");
    const signIn = await signInForm(form({ email: "a@x.dev", password: "brand new pass" }), deps);
    expect(signIn).toEqual({ ok: true });
    const again = await resetPasswordForm(form({ token, newPassword: "another pass" }), deps);
    expect(english()(again.error ?? "")).toMatch(/expired or was used/);
  });

  test("a bad token and a short password are refused", async () => {
    const bad = await resetPasswordForm(form({ token: "nope", newPassword: "long enough" }), deps);
    expect(english()(bad.error ?? "")).toMatch(/expired or was used/);
    expect(await resetPasswordForm(form({ newPassword: "long enough" }), deps)).toEqual({
      error: bad.error,
    });
    const short = await resetPasswordForm(form({ token: "t", newPassword: "short" }), deps);
    expect(Object.keys(short.fields ?? {})).toEqual(["newPassword"]);
  });

  test("forgot-password shares the auth form limit", async () => {
    const limited = { ...deps, limiter: createRateLimiter({ kv: memoryKv() }) };
    for (let i = 0; i < 10; i++) await forgotPasswordForm(form({ email: "a@x.dev" }), limited);
    expect(
      english()((await forgotPasswordForm(form({ email: "a@x.dev" }), limited)).error),
    ).toMatch(/Too many tries/);
  });
});

describe("changePasswordForm notice", () => {
  test("a password change mails the owner", async () => {
    const { headers } = await signUp(auth, "a@x.dev");
    const state = await changePasswordForm(
      form({ currentPassword: password, newPassword: "a new password" }),
      { ...deps, headers },
    );
    expect(state).toEqual({ ok: true });
    expect(mailer.sent.map((m) => [m.to, m.subject])).toEqual([
      ["a@x.dev", "Your password was changed"],
    ]);
  });
});

describe("email verification", () => {
  beforeEach(() => {
    auth = testAuth({ mailer, requireVerification: true });
    deps = { ...deps, auth };
  });

  test("the first account is the admin and counts as confirmed", async () => {
    const state = await registerForm(
      form({ name: "Ada", email: "ada@x.dev", password: "long enough" }),
      deps,
    );
    expect(state).toEqual({ ok: true });
    expect(mailer.sent).toEqual([]);
  });

  test("an invited account must confirm before it can sign in", async () => {
    await registerForm(form({ name: "Ada", email: "ada@x.dev", password: "long enough" }), deps);
    const admin = (
      await auth.api.signInEmail({ body: { email: "ada@x.dev", password: "long enough" } })
    ).user;
    const invite = await createInvite(
      { kind: "user", id: admin.id, role: "admin" },
      { role: "user", email: null },
      { db },
    );
    const state = await registerForm(
      form({ name: "Bo", email: "bo@x.dev", password: "long enough", token: invite.token }),
      deps,
    );
    expect(state).toEqual({ ok: true, verify: true });
    expect(mailer.sent.map((m) => [m.to, m.subject])).toEqual([["bo@x.dev", "Confirm your email"]]);
    const blocked = await signInForm(form({ email: "bo@x.dev", password: "long enough" }), deps);
    expect(english()(blocked.error ?? "")).toMatch(/Confirm your email first/);
    expect(mailer.sent).toHaveLength(2);
  });
});

describe("review fixes", () => {
  const hangOn = (subject: string): MemoryMailer => {
    const inner = memoryMailer();
    return {
      ...inner,
      send: (m) => (m.subject === subject ? new Promise(() => undefined) : inner.send(m)),
    };
  };

  test("forgot-password mails one address at most 3 times an hour, answering the same", async () => {
    await signUp(auth, "a@x.dev");
    const limited = { ...deps, limiter: createRateLimiter({ kv: memoryKv() }) };
    for (let i = 0; i < 5; i++)
      expect(await forgotPasswordForm(form({ email: "a@x.dev" }), limited)).toEqual({ ok: true });
    expect(mailer.sent).toHaveLength(3);
  });

  test("forgot-password takes at least the minimum time, account or not", async () => {
    const started = Date.now();
    await forgotPasswordForm(form({ email: "nobody@x.dev" }), { ...deps, minResponseMs: 60 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
  });

  test("a reset password the server refuses for length is a field error, not an expired link", async () => {
    const refuse = Object.assign(new Error("short"), {
      statusCode: 400,
      body: { code: "PASSWORD_TOO_SHORT" },
    });
    const stub = {
      ...auth,
      api: { ...auth.api, resetPassword: async () => Promise.reject(refuse) },
    };
    const state = await resetPasswordForm(form({ token: "t", newPassword: "long enough" }), {
      ...deps,
      auth: stub as unknown as Auth,
    });
    expect(Object.keys(state.fields ?? {})).toEqual(["newPassword"]);
  });

  test("a password change does not wait for the notice", async () => {
    const { headers } = await signUp(auth, "a@x.dev");
    const tasks: Promise<unknown>[] = [];
    const state = await changePasswordForm(
      form({ currentPassword: password, newPassword: "a new password" }),
      {
        ...deps,
        headers,
        mailer: hangOn("Your password was changed"),
        defer: (t) => tasks.push(t),
      },
    );
    expect(state).toEqual({ ok: true });
    expect(tasks).toHaveLength(1);
  }, 2000);

  test("a reset does not wait for the notice", async () => {
    const slow = hangOn("Your password was changed");
    const tasks: Promise<unknown>[] = [];
    auth = testAuth({ mailer: slow, background: (t) => void tasks.push(t) });
    await signUp(auth, "a@x.dev");
    await auth.api.requestPasswordReset({ body: { email: "a@x.dev" } });
    await Promise.all(tasks.splice(0));
    const text = (slow as MemoryMailer).sent.at(-1)?.text ?? "";
    const token = decodeURIComponent(/token=([\w%-]+)/.exec(text)?.[1] ?? "");
    const state = await resetPasswordForm(form({ token, newPassword: "brand new pass" }), {
      ...deps,
      auth,
    });
    expect(state).toEqual({ ok: true });
  }, 2000);

  test("verification on: the first admin is confirmed in one write", async () => {
    auth = testAuth({ mailer, requireVerification: true });
    const adapter = (await auth.$context).internalAdapter;
    const spy = vi.spyOn(adapter, "updateUser").mockRejectedValue(new Error("db blip"));
    const state = await registerForm(
      form({ name: "Ada", email: "ada@x.dev", password: "long enough" }),
      { ...deps, auth },
    );
    expect(state).toEqual({ ok: true });
    spy.mockRestore();
  });

  test("an unconfirmed account trying to sign in gets at most 3 links an hour", async () => {
    auth = testAuth({ mailer, requireVerification: true });
    const d = { ...deps, auth, limiter: createRateLimiter({ kv: memoryKv() }) };
    await registerForm(form({ name: "Ada", email: "ada@x.dev", password: "long enough" }), d);
    await auth.api.createUser({
      body: { name: "Bo", email: "bo@x.dev", password: "long enough", role: "user" },
    });
    for (let i = 0; i < 5; i++) {
      const state = await signInForm(form({ email: "bo@x.dev", password: "long enough" }), d);
      expect(english()(state.error ?? "")).toMatch(/Confirm your email first/);
    }
    expect(mailer.sent.filter((m) => m.to === "bo@x.dev")).toHaveLength(3);
  });
});

describe("lostPasskeyForm", () => {
  const passkeyDeps = (): FormDeps => ({
    ...deps,
    auth: testAuth({
      mailer,
      signIn: { password: false, passkey: true, magicLink: false, totp: false },
      mailDb: async () => db,
    }),
  });

  test("an account gets an add-a-passkey link that resolves to it; an unknown email gets nothing", async () => {
    const d = passkeyDeps();
    const { user } = await d.auth.api.createUser({
      body: { name: "A", email: "a@x.dev", role: "user" },
    });
    expect(await lostPasskeyForm(form({ email: "A@x.dev" }), d)).toEqual({ ok: true });
    expect(await lostPasskeyForm(form({ email: "nobody@x.dev" }), d)).toEqual({ ok: true });
    expect(mailer.sent.map((m) => m.to)).toEqual(["a@x.dev"]);
    const token = /add-passkey\?token=([\w%-]+)/.exec(mailer.sent[0]?.text ?? "")?.[1] ?? "";
    expect((await resolveEnrolment(decodeURIComponent(token), { db, auth: d.auth })).id).toBe(
      user.id,
    );
  });

  test("with passkeys off it answers the same and sends nothing", async () => {
    const off = {
      ...deps,
      auth: testAuth({
        mailer,
        signIn: { password: true, passkey: false, magicLink: false, totp: false },
        mailDb: async () => db,
      }),
    };
    await signUp(off.auth, "a@x.dev");
    expect(await lostPasskeyForm(form({ email: "a@x.dev" }), off)).toEqual({ ok: true });
    expect(mailer.sent).toEqual([]);
  });

  test("mails one address at most 3 times an hour, and never answers early", async () => {
    const d = { ...passkeyDeps(), limiter: createRateLimiter({ kv: memoryKv() }) };
    await d.auth.api.createUser({ body: { name: "A", email: "a@x.dev", role: "user" } });
    for (let i = 0; i < 5; i++)
      expect(await lostPasskeyForm(form({ email: "a@x.dev" }), d)).toEqual({ ok: true });
    expect(mailer.sent).toHaveLength(3);
    const started = Date.now();
    await lostPasskeyForm(form({ email: "nobody@x.dev" }), { ...d, minResponseMs: 60 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
  });
});

describe("magicLinkForm", () => {
  const sent = { ok: true };

  test("an account gets a sign-in link; an unknown email gets nothing and no account", async () => {
    const d = { ...deps, auth: testAuth({ mailer, mailDb: async () => db }) };
    await signUp(d.auth, "a@x.dev");
    expect(await magicLinkForm(form({ email: "A@x.dev" }), d)).toEqual(sent);
    expect(await magicLinkForm(form({ email: "nobody@x.dev" }), d)).toEqual(sent);
    expect(mailer.sent.map((m) => m.to)).toEqual(["a@x.dev"]);
    expect(mailer.sent[0]?.text).toMatch(/\/api\/auth\/magic-link\/verify\?token=/);
    const ctx = await d.auth.$context;
    expect(await ctx.internalAdapter.findUserByEmail("nobody@x.dev")).toBeNull();
  });

  test("with magic links off it answers the same and sends nothing", async () => {
    const off = {
      ...deps,
      auth: testAuth({
        mailer,
        signIn: { password: true, passkey: false, magicLink: false, totp: false },
        mailDb: async () => db,
      }),
    };
    await signUp(off.auth, "a@x.dev");
    expect(await magicLinkForm(form({ email: "a@x.dev" }), off)).toEqual(sent);
    expect(mailer.sent).toEqual([]);
  });

  test("mails one address at most 3 times an hour, and never answers early", async () => {
    const d = {
      ...deps,
      auth: testAuth({ mailer, mailDb: async () => db }),
      limiter: createRateLimiter({ kv: memoryKv() }),
    };
    await signUp(d.auth, "a@x.dev");
    for (let i = 0; i < 5; i++)
      expect(await magicLinkForm(form({ email: "a@x.dev" }), d)).toEqual(sent);
    expect(mailer.sent).toHaveLength(3);
    const started = Date.now();
    await magicLinkForm(form({ email: "nobody@x.dev" }), { ...d, minResponseMs: 60 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
  });
});

describe("two-factor forms", () => {
  const codeFor = (uri: string): Promise<string> =>
    createOTP(
      new TextDecoder().decode(base32.decode(new URL(uri).searchParams.get("secret") ?? "")),
    ).totp();

  const cookieOf = (res: Response): Headers =>
    new Headers({
      cookie: res.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    });

  /** Sign up and turn TOTP on through the forms; returns the URI, backup codes and new headers. */
  const setUp = async () => {
    const { headers } = await signUp(auth, "t@x.dev");
    const on = await enableTotpForm(form({ password }), { ...deps, headers });
    expect(on.ok).toBe(true);
    const uri = on.totpURI ?? "";
    expect(on.backupCodes).toHaveLength(10);
    const done = await confirmTotpForm(form({ code: await codeFor(uri) }), { ...deps, headers });
    expect(done).toEqual({ ok: true });
    return { uri, backupCodes: on.backupCodes ?? [] };
  };

  /** A password sign-in over HTTP: its two_factor cookie, as the browser would hold it. */
  const challenge = async (): Promise<Headers> =>
    cookieOf(
      await auth.handler(
        new Request("http://localhost:3000/api/auth/sign-in/email", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "t@x.dev", password }),
        }),
      ),
    );

  test("enable with a wrong password is refused", async () => {
    const { headers } = await signUp(auth, "t@x.dev");
    expect(
      await enableTotpForm(form({ password: "wrong password!" }), { ...deps, headers }),
    ).toEqual({
      fields: { password: "account.errors.notYourPassword" },
    });
  });

  test("signInForm on a TOTP account asks for the code", async () => {
    await setUp();
    expect(await signInForm(form({ email: "t@x.dev", password }), deps)).toEqual({
      ok: true,
      twoFactor: true,
    });
  });

  test("verifyTotpForm: a wrong code is refused, the right one or a backup code signs in", async () => {
    const { uri, backupCodes } = await setUp();
    const headers = await challenge();
    expect(await verifyTotpForm(form({ code: "000000" }), { ...deps, headers })).toMatchObject({
      fields: { code: "account.errors.badCode" },
    });
    expect(await verifyTotpForm(form({ code: await codeFor(uri) }), { ...deps, headers })).toEqual({
      ok: true,
    });
    const again = await challenge();
    expect(
      await verifyTotpForm(form({ code: backupCodes[0] ?? "" }), { ...deps, headers: again }),
    ).toEqual({ ok: true });
  });

  test("regenerate and disable need the password", async () => {
    const { uri } = await setUp();
    const signedIn = cookieOf(
      await auth.handler(
        new Request("http://localhost:3000/api/auth/two-factor/verify-totp", {
          method: "POST",
          headers: { ...Object.fromEntries(await challenge()), "content-type": "application/json" },
          body: JSON.stringify({ code: await codeFor(uri) }),
        }),
      ),
    );
    const d = { ...deps, headers: signedIn };
    const wrong = { fields: { password: "account.errors.notYourPassword" } };
    expect(await regenerateBackupCodesForm(form({ password: "wrong password!" }), d)).toEqual(
      wrong,
    );
    const fresh = await regenerateBackupCodesForm(form({ password }), d);
    expect(fresh.backupCodes).toHaveLength(10);
    expect(await disableTotpForm(form({ password: "wrong password!" }), d)).toEqual(wrong);
    expect(await disableTotpForm(form({ password }), d)).toEqual({ ok: true });
  });

  test("verifyTotpForm caps wrong codes per challenge, whatever the IP", async () => {
    await setUp();
    const cookie = (await challenge()).get("cookie") ?? "";
    const limiter = createRateLimiter({ kv: memoryKv() });
    const tries = [];
    for (let i = 0; i < 7; i++)
      tries.push(
        await verifyTotpForm(form({ code: "000000" }), {
          ...deps,
          limiter,
          headers: new Headers({ cookie, "x-real-ip": `10.0.0.${i}` }),
        }),
      );
    expect(tries.at(-1)).toMatchObject({ error: expect.stringMatching(/./) });
    expect(tries.at(-1)?.fields).toBeUndefined();
  });
});

describe("captcha", () => {
  const refuse = { verifyCaptcha: async () => false };
  const fields = { name: "Bo", email: "a@x.dev", password, confirm: password };
  const guarded = { signInForm, registerForm, forgotPasswordForm, lostPasskeyForm, magicLinkForm };

  test.each(Object.entries(guarded))(
    "%s refuses a failed check before anything else",
    async (_, run) => {
      await signUp(auth, "a@x.dev");
      const before = mailer.sent.length;
      const state = await run(form(fields), { ...deps, ...refuse });
      expect(state.error).toBe("account.errors.captcha");
      expect(state.values?.email).toBe("a@x.dev");
      expect(mailer.sent).toHaveLength(before);
    },
  );

  test.each([
    ["sign-in", signInForm],
    ["register", registerForm],
    ["forgot-password", forgotPasswordForm],
    ["lost-passkey", lostPasskeyForm],
    ["magic-link", magicLinkForm],
  ] as const)("%s asks for a token made for that form", async (action, run) => {
    const verifyCaptcha = vi.fn(async () => false);
    await run(form(fields), { ...deps, verifyCaptcha, minResponseMs: 0 });
    expect(verifyCaptcha).toHaveBeenCalledWith(expect.any(FormData), action);
  });

  test("a refused register makes no account", async () => {
    await registerForm(form({ ...fields, email: "new@x.dev" }), { ...deps, ...refuse });
    const ctx = await auth.$context;
    expect(await ctx.internalAdapter.findUserByEmail("new@x.dev")).toBeNull();
  });

  test("a passed check signs in as before", async () => {
    await signUp(auth, "a@x.dev");
    const pass = { verifyCaptcha: async () => true };
    expect(await signInForm(form({ email: "a@x.dev", password }), { ...deps, ...pass })).toEqual({
      ok: true,
    });
  });

  test("forgot-password keeps its minimum time when the check fails", async () => {
    const started = Date.now();
    await forgotPasswordForm(form({ email: "a@x.dev" }), { ...deps, ...refuse, minResponseMs: 60 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
  });
});
