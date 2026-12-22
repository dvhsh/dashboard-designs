/**
 * @file forms.errors.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What the auth form handlers answer when better-auth refuses or fails: a known refusal becomes a message, anything else is thrown so it is reported. A fake auth API gives each status; forms.db.test.ts covers the real one.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import {
  changePasswordForm,
  confirmTotpForm,
  disableTotpForm,
  enableTotpForm,
  type FormDeps,
  type FormState,
  forgotPasswordForm,
  listKeys,
  listSessions,
  lostPasskeyForm,
  magicLinkForm,
  registerForm,
  renameForm,
  resetPasswordForm,
  signInForm,
  verifyTotpForm,
} from "@/lib/auth/forms";

type Handler = (form: FormData, deps: FormDeps) => Promise<FormState>;

const form = (fields: Record<string, string>): FormData => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

/** Deps whose auth API holds only the given calls. */
const withApi = (api: Record<string, unknown>, extra: Partial<FormDeps> = {}): FormDeps =>
  ({
    auth: { api, options: { emailAndPassword: { enabled: true } } },
    headers: new Headers(),
    minResponseMs: 0,
    ...extra,
  }) as unknown as FormDeps;

/** An auth call that fails the way better-auth does. */
const refuses = (statusCode: number, code?: string, message = "refused") =>
  vi.fn().mockRejectedValue(Object.assign(new Error(message), { statusCode, body: { code } }));

const secret = "correct horse battery";
const signIn = form({ email: "a@x.dev", password: secret });
const current = form({ password: secret });
const digits = form({ code: "123456" });
const change = form({ currentPassword: secret, newPassword: "new password 1" });
const reset = form({ token: "t", newPassword: "new password 1" });

describe("a refusal the person can act on becomes a message", () => {
  const ended = { error: "errors.UNAUTHORIZED" };
  const badCode = { fields: { code: "account.errors.badCode" } };
  const notYours = { fields: { password: "account.errors.notYourPassword" } };
  test.each<[string, Handler, FormData, string, ReturnType<typeof refuses>, FormState]>([
    [
      "sign-in, banned",
      signInForm,
      signIn,
      "signInEmail",
      refuses(403),
      { error: "account.errors.blocked", values: { email: "a@x.dev" } },
    ],
    ["TOTP on, wrong password", enableTotpForm, current, "enableTwoFactor", refuses(400), notYours],
    ["TOTP on, session over", enableTotpForm, current, "enableTwoFactor", refuses(401), ended],
    [
      "TOTP off, required by policy",
      disableTotpForm,
      current,
      "disableTwoFactor",
      refuses(403, undefined, "required here"),
      { error: "required here" },
    ],
    [
      "TOTP confirm, wrong code",
      confirmTotpForm,
      digits,
      "verifyTOTP",
      refuses(401, "INVALID_CODE"),
      badCode,
    ],
    ["TOTP confirm, bad request", confirmTotpForm, digits, "verifyTOTP", refuses(400), badCode],
    ["TOTP confirm, session over", confirmTotpForm, digits, "verifyTOTP", refuses(401), ended],
    ["TOTP sign-in, wrong code", verifyTotpForm, digits, "verifyTOTP", refuses(401), badCode],
    [
      "reset, link used",
      resetPasswordForm,
      reset,
      "resetPassword",
      refuses(400, "INVALID_TOKEN"),
      { error: "account.errors.resetInvalid" },
    ],
  ])("%s", async (_, run, data, call, api, answer) => {
    expect(await run(data, withApi({ [call]: api }))).toEqual(answer);
  });
});

describe("an unexpected failure is thrown, never shown as the person's mistake", () => {
  test.each<[string, Handler, FormData, string]>([
    ["sign-in", signInForm, signIn, "signInEmail"],
    ["TOTP on", enableTotpForm, current, "enableTwoFactor"],
    ["TOTP confirm", confirmTotpForm, digits, "verifyTOTP"],
    ["TOTP sign-in", verifyTotpForm, digits, "verifyTOTP"],
    ["backup code", verifyTotpForm, form({ code: "abcde-fghij" }), "verifyBackupCode"],
    ["reset", resetPasswordForm, reset, "resetPassword"],
    ["password change", changePasswordForm, change, "changePassword"],
    ["rename", renameForm, form({ name: "Ada" }), "updateUser"],
  ])("%s", async (_, run, data, call) => {
    await expect(run(data, withApi({ [call]: refuses(500) }))).rejects.toThrow("refused");
  });

  test("TOTP setup that starts another method", async () => {
    const deps = withApi({ enableTwoFactor: vi.fn().mockResolvedValue({ method: "otp" }) });
    await expect(enableTotpForm(current, deps)).rejects.toThrow("did not start TOTP");
  });
});

describe("before any auth call", () => {
  test.each<[string, Handler, string]>([
    ["sign-in", signInForm, "email"],
    ["register", registerForm, "email"],
    ["forgot password", forgotPasswordForm, "email"],
    ["lost passkey", lostPasskeyForm, "email"],
    ["magic link", magicLinkForm, "email"],
    ["TOTP on", enableTotpForm, "password"],
    ["TOTP confirm", confirmTotpForm, "code"],
    ["TOTP sign-in", verifyTotpForm, "code"],
    ["password change", changePasswordForm, "currentPassword"],
  ])("%s names the field an empty form is missing", async (_, run, field) => {
    expect((await run(form({}), withApi({}))).fields).toHaveProperty(field);
  });

  test.each<[string, Handler]>([
    ["sign-in", signInForm],
    ["register", registerForm],
    ["forgot password", forgotPasswordForm],
    ["lost passkey", lostPasskeyForm],
    ["magic link", magicLinkForm],
    ["TOTP sign-in", verifyTotpForm],
  ])("%s is refused past the limit", async (_, run) => {
    const limiter = { hit: vi.fn().mockResolvedValue({ allowed: false }) };
    const deps = withApi({}, { limiter } as unknown as Partial<FormDeps>);
    expect((await run(signIn, deps)).error).toBe("account.errors.slowDown");
  });

  test.each<[string, Handler]>([
    ["lost passkey", lostPasskeyForm],
    ["magic link", magicLinkForm],
  ])("%s is refused when the captcha fails", async (_, run) => {
    const deps = withApi({}, { verifyCaptcha: async () => false });
    expect((await run(signIn, deps)).error).toBe("account.errors.captcha");
  });
});

describe("lists", () => {
  const at = (day: number) => new Date(Date.UTC(2026, 11, day));

  test("sessions: current first, then newest; a missing agent or IP is null", async () => {
    const all = [
      { id: "old", token: "t1", createdAt: at(1) },
      { id: "new", token: "t2", createdAt: at(3), userAgent: "UA", ipAddress: "1.2.3.4" },
      { id: "me", token: "t3", createdAt: at(2) },
    ];
    const deps = withApi({
      getSession: async () => ({ session: { id: "me" } }),
      listSessions: async () => all,
    });
    const rows = await listSessions(deps);
    expect(rows.map((r) => r.id)).toEqual(["me", "new", "old"]);
    expect(rows[1]).toMatchObject({ userAgent: "UA", ip: "1.2.3.4" });
    expect(rows[2]).toMatchObject({ userAgent: null, ip: null });
  });

  test("sessions of someone signed out: UNAUTHORIZED", async () => {
    await expect(listSessions(withApi({ getSession: async () => null }))).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  test("keys: newest first, from either shape better-auth answers with", async () => {
    const keys = [
      { id: "a", createdAt: at(1) },
      { id: "b", createdAt: at(2), name: "CI", start: "sk_", enabled: false },
    ];
    const rows = await listKeys(withApi({ listApiKeys: async () => ({ apiKeys: keys }) }));
    expect(rows.map((k) => k.id)).toEqual(["b", "a"]);
    expect(rows[1]).toMatchObject({ name: null, start: null, enabled: true });
    expect(await listKeys(withApi({ listApiKeys: async () => keys }))).toEqual(rows);
  });
});
