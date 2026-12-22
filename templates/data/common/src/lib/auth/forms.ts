/**
 * @file forms.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What the default pages' forms do: sign in, register, forgot and reset password,
 * change password, rename, list and revoke sessions, list keys. Server actions in src/app call these with real deps.
 * @whererun [SERVER]
 */

import { z } from "zod";
import { PASSWORD_MIN } from "@/constants/auth";
import type { CaptchaAction } from "@/constants/captcha";
import { FORGOT_MIN_MS } from "@/constants/mail";
import { currentLocale } from "@/i18n/current-locale";
import { keyWith } from "@/i18n/key-with";
import { type Auth, signInMethods } from "@/lib/auth/auth";
import { hashToken, registerAccount } from "@/lib/auth/invites";
import { issueEnrolment } from "@/lib/auth/passkeys";
import { recordAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { fieldErrors } from "@/lib/http/body";
import { clientIp } from "@/lib/http/client-ip";
import type { RateLimiter, RateLimitRule } from "@/lib/http/rate-limit";
import { acceptTerms } from "@/lib/legal/acceptance";
import { addPasskeyLink, addPasskeyMail, passwordChangedMail } from "@/lib/mail/messages";
import { sendMail } from "@/lib/mail/send";
import { mailLang } from "@/lib/mail/text";
import type { Mailer } from "@/lib/mail/types";

/** What a form shows after a submit. `values` refills the fields that are safe to echo. */
export type FormState = {
  ok?: boolean;
  /** The account exists but signing in failed: send the user to the sign-in page. */
  signIn?: boolean;
  /** The account exists and must confirm its email first. */
  verify?: boolean;
  /** Passwords off: the one-time token the browser registers the first passkey with. */
  enrol?: string;
  /** Signed in with a password; TOTP is on, so the code comes next (/verify-2fa). */
  twoFactor?: boolean;
  /** TOTP setup: the otpauth:// URI for the QR code. */
  totpURI?: string;
  /** Backup codes, shown once. */
  backupCodes?: string[];
  error?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

/** Real or test collaborators for one request. */
export type FormDeps = {
  auth: Auth;
  db: Db;
  headers: Headers;
  limiter?: RateLimiter;
  /** Sends the password-changed notice. */
  mailer: Mailer;
  /** Runs a send after the response (`after()`). Unset: sends are awaited. */
  defer?: (task: Promise<unknown>) => void;
  /** Forgot-password's shortest answer; FORGOT_MIN_MS by default. */
  minResponseMs?: number;
  /** Legal mode: the terms version and age floor sign-up must accept. Unset: legal mode is off. */
  legal?: { version: string; minAge: number } | null;
  /** Checks the form's captcha token was made for `action`. Unset: captcha is off. */
  verifyCaptcha?: (form: FormData, action: CaptchaAction) => Promise<boolean>;
};

/** Sign-in, register and forgot-password attempts per IP per minute. */
export const AUTH_FORM_LIMIT: RateLimitRule = { scope: "auth-form", limit: 10, windowSeconds: 60 };

const WRONG = "account.errors.wrong";
const SLOW_DOWN = "account.errors.slowDown";
const ENDED = "errors.UNAUTHORIZED";
/** Code tries per sign-in challenge (two_factor cookie), whatever the IP: 6 digits need a cap. */
export const TOTP_TRY_LIMIT: RateLimitRule = { scope: "totp-try", limit: 5, windowSeconds: 600 };

/** Emails to one address (reset or confirm links) per hour, so the forms cannot flood an inbox. */
export const MAIL_TO_LIMIT: RateLimitRule = { scope: "mail-to", limit: 3, windowSeconds: 3600 };

const UNVERIFIED = "account.errors.unverified";
const RESET_INVALID = "account.errors.resetInvalid";

const email = z.string().trim().toLowerCase().email("account.errors.enterEmail").max(254);
const password = z
  .string()
  .min(PASSWORD_MIN, keyWith("account.errors.passwordShort", { min: PASSWORD_MIN }))
  .max(128, "account.errors.max128");
const name = z.string().trim().min(1, "account.errors.enterName").max(100, "account.errors.max100");

const signInSchema = z.object({
  email,
  password: z.string().min(1, "account.errors.enterPassword"),
});
const registerSchema = z.object({ name, email, password, token: z.string().optional() });
const passkeyRegisterSchema = z.object({ name, email, token: z.string().optional() });
const passwordSchema = z.object({
  currentPassword: z.string().min(1, "account.errors.enterPassword"),
  newPassword: password,
});
const nameSchema = z.object({ name });
const currentSchema = z.object({ password: z.string().min(1, "account.errors.enterPassword") });
const codeSchema = z.object({
  code: z.string().trim().min(6, "account.errors.enterCode").max(32),
  trust: z.string().optional(),
});
const forgotSchema = z.object({ email });
const resetSchema = z.object({ token: z.string().min(1, RESET_INVALID), newPassword: password });

const read = (form: FormData): Record<string, string> =>
  Object.fromEntries(
    [...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string"),
  );

const limited = async ({ limiter, headers }: FormDeps): Promise<boolean> =>
  limiter ? !(await limiter.hit(AUTH_FORM_LIMIT, clientIp(headers))).allowed : false;

/** True when another email may go to `address` this hour. Keyed on a hash, never the address. */
const mayMail = async ({ limiter }: FormDeps, address: string): Promise<boolean> =>
  limiter ? (await limiter.hit(MAIL_TO_LIMIT, await hashToken(address))).allowed : true;

/** The answer when the captcha check fails. */
export const CAPTCHA_FAILED = "account.errors.captcha";

/** True when captcha is off or the form's token checks out for `action`. */
const captchaPassed = async (
  { verifyCaptcha }: FormDeps,
  form: FormData,
  action: CaptchaAction,
): Promise<boolean> => (verifyCaptcha ? verifyCaptcha(form, action) : true);

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const status = (error: unknown): number | undefined =>
  (error as { statusCode?: number }).statusCode;

const code = (error: unknown): string | undefined =>
  (error as { body?: { code?: string } }).body?.code;

/**
 * Sign in with email and password. The same message for an unknown email and a wrong password.
 * @param form The submitted form.
 * @param deps Auth, headers and the limiter.
 */
export const signInForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const raw = read(form);
  const values = { email: raw.email ?? "" };
  if (await limited(deps)) return { error: SLOW_DOWN, values };
  if (!(await captchaPassed(deps, form, "sign-in"))) return { error: CAPTCHA_FAILED, values };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  try {
    const signedIn = await deps.auth.api.signInEmail({ body: parsed.data, headers: deps.headers });
    // TOTP on: no session yet, only the two_factor cookie; the code comes next.
    if ("twoFactorRedirect" in signedIn && signedIn.twoFactorRedirect)
      return { ok: true, twoFactor: true };
    return { ok: true };
  } catch (error) {
    const http = status(error);
    if (http === 401 || http === 400) return { error: WRONG, values };
    if (http === 403 && code(error) === "EMAIL_NOT_VERIFIED") {
      if (await mayMail(deps, parsed.data.email))
        await deps.auth.api.sendVerificationEmail({
          body: { email: parsed.data.email, callbackURL: "/overview" },
        });
      return { error: UNVERIFIED, values };
    }
    if (http === 403) return { error: "account.errors.blocked", values };
    throw error;
  }
};

/**
 * Make an account (first user, invite or open sign-up), then sign in.
 * @param form The submitted form, with `token` when it came from an invite link.
 * @param deps Auth, database, headers and the limiter.
 */
export const registerForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const raw = read(form);
  const values = { name: raw.name ?? "", email: raw.email ?? "" };
  if (await limited(deps)) return { error: SLOW_DOWN, values };
  if (!(await captchaPassed(deps, form, "register"))) return { error: CAPTCHA_FAILED, values };
  const withPassword = Boolean(deps.auth.options.emailAndPassword?.enabled);
  const parsed = (withPassword ? registerSchema : passkeyRegisterSchema).safeParse(raw);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  // Legal mode: the age floor and the terms are confirmed in one required box.
  if (deps.legal && form.get("acceptLegal") !== "on")
    return { fields: { acceptLegal: "account.errors.acceptLegal" }, values };
  let verify = false;
  let enrol: string | undefined;
  let userId: string;
  try {
    ({ verify, enrol, userId } = await registerAccount(
      { ...parsed.data, token: parsed.data.token || undefined },
      deps,
    ));
  } catch (error) {
    if (error instanceof AppError && (error.code === "FORBIDDEN" || error.code === "CONFLICT"))
      return { error: error.message, values };
    throw error;
  }
  if (deps.legal) await acceptTerms(userId, { db: deps.db, version: deps.legal.version });
  if (verify) return { ok: true, verify: true, ...(enrol ? { enrol } : {}) };
  if (enrol) return { ok: true, enrol };
  const { email: address, password: secret = "" } = parsed.data as {
    email: string;
    password?: string;
  };
  try {
    await deps.auth.api.signInEmail({
      body: { email: address, password: secret },
      headers: deps.headers,
    });
    return { ok: true };
  } catch {
    // The account exists now; a resubmit would say "already exists". Let them sign in instead.
    return { ok: true, signIn: true };
  }
};

/**
 * Ask for a reset link. Always the same answer, whether or not the email has an account; the
 * send runs after the response, so the timing does not tell either.
 * @param form `email`.
 * @param deps Auth, headers and the limiter.
 */
export const forgotPasswordForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const started = Date.now();
  const raw = read(form);
  const values = { email: raw.email ?? "" };
  if (await limited(deps)) return { error: SLOW_DOWN, values };
  if (!(await captchaPassed(deps, form, "forgot-password"))) {
    await sleep((deps.minResponseMs ?? FORGOT_MIN_MS) - (Date.now() - started));
    return { error: CAPTCHA_FAILED, values };
  }
  const parsed = forgotSchema.safeParse(raw);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  // Past the per-address cap the answer is the same; only the email is skipped.
  if (await mayMail(deps, parsed.data.email))
    await deps.auth.api.requestPasswordReset({ body: { email: parsed.data.email } });
  await sleep((deps.minResponseMs ?? FORGOT_MIN_MS) - (Date.now() - started));
  return { ok: true };
};

/**
 * Ask for a link to add a passkey (lost passkey). Always the same answer, never faster than
 * FORGOT_MIN_MS, and at most MAIL_TO_LIMIT links an hour to one address.
 * @param form `email`.
 * @param deps Auth, database, mailer, headers and the limiter.
 */
export const lostPasskeyForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const started = Date.now();
  const raw = read(form);
  const values = { email: raw.email ?? "" };
  if (await limited(deps)) return { error: SLOW_DOWN, values };
  if (!(await captchaPassed(deps, form, "lost-passkey"))) {
    await sleep((deps.minResponseMs ?? FORGOT_MIN_MS) - (Date.now() - started));
    return { error: CAPTCHA_FAILED, values };
  }
  const parsed = forgotSchema.safeParse(raw);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const ctx = await deps.auth.$context;
  // Passkeys off: the page is a 404, but the action can still be posted to. Same answer, no mail.
  const found = signInMethods(deps.auth).passkey
    ? await ctx.internalAdapter.findUserByEmail(parsed.data.email)
    : null;
  if (found && (await mayMail(deps, parsed.data.email))) {
    const { user } = found;
    const token = await issueEnrolment(user.id, "recover", deps);
    await recordAudit(deps.db, {
      actorKind: "user",
      actorId: user.id,
      action: "passkey.recover",
      targetType: "user",
      targetId: user.id,
    });
    const lang = await mailLang(await currentLocale());
    const mail = addPasskeyMail(user.email, addPasskeyLink(ctx.baseURL, token, lang.locale), lang);
    const send = sendMail(mail, { mailer: deps.mailer, db: deps.db });
    if (deps.defer) deps.defer(send);
    else await send;
  }
  await sleep((deps.minResponseMs ?? FORGOT_MIN_MS) - (Date.now() - started));
  return { ok: true };
};

/**
 * Ask for a sign-in link. Always the same answer (the page shows MAGIC_LINK_SENT), never faster
 * than FORGOT_MIN_MS, at most MAIL_TO_LIMIT links an hour to one address, and never for an email
 * without an account: a link does not make one.
 * @param form `email`.
 * @param deps Auth, database, headers and the limiter.
 */
export const magicLinkForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const started = Date.now();
  const raw = read(form);
  const values = { email: raw.email ?? "" };
  if (await limited(deps)) return { error: SLOW_DOWN, values };
  if (!(await captchaPassed(deps, form, "magic-link"))) {
    await sleep((deps.minResponseMs ?? FORGOT_MIN_MS) - (Date.now() - started));
    return { error: CAPTCHA_FAILED, values };
  }
  const parsed = forgotSchema.safeParse(raw);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const ctx = await deps.auth.$context;
  // Magic links off: the button is gone, but the action can still be posted to. Same answer.
  const found = signInMethods(deps.auth).magicLink
    ? await ctx.internalAdapter.findUserByEmail(parsed.data.email)
    : null;
  if (found && (await mayMail(deps, parsed.data.email))) {
    await deps.auth.api.signInMagicLink({
      body: { email: found.user.email, callbackURL: "/overview" },
      headers: new Headers(),
    });
    await recordAudit(deps.db, {
      actorKind: "user",
      actorId: found.user.id,
      action: "magic-link.send",
      targetType: "user",
      targetId: found.user.id,
    });
  }
  await sleep((deps.minResponseMs ?? FORGOT_MIN_MS) - (Date.now() - started));
  return { ok: true };
};

const NOT_YOURS = { fields: { password: "account.errors.notYourPassword" } };
const BAD_CODE = "account.errors.badCode";

/** Runs a password-checked two-factor call; a wrong password is a field error, not a throw. */
const withPassword = async (
  form: FormData,
  run: (password: string) => Promise<FormState>,
): Promise<FormState> => {
  const parsed = currentSchema.safeParse(read(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  try {
    return await run(parsed.data.password);
  } catch (error) {
    if (status(error) === 400 || code(error) === "INVALID_PASSWORD") return NOT_YOURS;
    if (status(error) === 401) return { error: ENDED };
    if (status(error) === 403) return { error: (error as Error).message };
    throw error;
  }
};

/**
 * Start TOTP setup: a new secret and backup codes. TOTP stays off until confirmTotpForm.
 * @param form `password`.
 * @param deps Auth and the request headers.
 */
export const enableTotpForm = async (form: FormData, deps: FormDeps): Promise<FormState> =>
  withPassword(form, async (password) => {
    const made = await deps.auth.api.enableTwoFactor({
      body: { password, method: "totp" },
      headers: deps.headers,
    });
    if (made.method !== "totp") throw new Error("two-factor enable did not start TOTP");
    return { ok: true, totpURI: made.totpURI, backupCodes: made.backupCodes };
  });

/**
 * Finish TOTP setup with a code from the app. Starts a new session (cookie set by nextCookies).
 * @param form `code`.
 * @param deps Auth and the request headers.
 */
export const confirmTotpForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const parsed = codeSchema.safeParse(read(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  try {
    await deps.auth.api.verifyTOTP({ body: { code: parsed.data.code }, headers: deps.headers });
    return { ok: true };
  } catch (error) {
    if (status(error) === 401 && code(error) !== "INVALID_CODE") return { error: ENDED };
    if (status(error) === 400 || status(error) === 401) return { fields: { code: BAD_CODE } };
    throw error;
  }
};

/**
 * Answer the sign-in challenge with a 6-digit code or a backup code. `trust` skips the challenge
 * on this device for TRUST_DEVICE_DAYS.
 * @param form `code` and `trust`.
 * @param deps Auth, headers (with the two_factor cookie) and the limiter.
 */
export const verifyTotpForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  if (await limited(deps)) return { error: SLOW_DOWN };
  const challenge = /(?:^|;\s*)[\w.-]*two_factor=([^;]+)/.exec(
    deps.headers.get("cookie") ?? "",
  )?.[1];
  if (
    challenge &&
    deps.limiter &&
    !(await deps.limiter.hit(TOTP_TRY_LIMIT, await hashToken(challenge))).allowed
  )
    return { error: SLOW_DOWN };
  const parsed = codeSchema.safeParse(read(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const body = { code: parsed.data.code, trustDevice: parsed.data.trust === "on" };
  try {
    if (/^\d{6}$/.test(parsed.data.code))
      await deps.auth.api.verifyTOTP({ body, headers: deps.headers });
    else await deps.auth.api.verifyBackupCode({ body, headers: deps.headers });
    return { ok: true };
  } catch (error) {
    const http = status(error);
    if (http === 400 || http === 401) return { fields: { code: BAD_CODE } };
    throw error;
  }
};

/**
 * Turn TOTP off. Refused while the TOTP policy requires it for this account.
 * @param form `password`.
 * @param deps Auth and the request headers.
 */
export const disableTotpForm = async (form: FormData, deps: FormDeps): Promise<FormState> =>
  withPassword(form, async (password) => {
    await deps.auth.api.disableTwoFactor({ body: { password }, headers: deps.headers });
    return { ok: true };
  });

/**
 * New backup codes; the old ones stop working.
 * @param form `password`.
 * @param deps Auth and the request headers.
 */
export const regenerateBackupCodesForm = async (
  form: FormData,
  deps: FormDeps,
): Promise<FormState> =>
  withPassword(form, async (password) => {
    const made = await deps.auth.api.generateBackupCodes({
      body: { password },
      headers: deps.headers,
    });
    return { ok: true, backupCodes: made.backupCodes };
  });

/**
 * Set a new password from a reset link. Every session of the account is signed out.
 * @param form `token` (from the link) and `newPassword`.
 * @param deps Auth.
 */
export const resetPasswordForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const parsed = resetSchema.safeParse(read(form));
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    return fields.token ? { error: RESET_INVALID } : { fields };
  }
  try {
    await deps.auth.api.resetPassword({ body: parsed.data });
    return { ok: true };
  } catch (error) {
    if (status(error) === 400 && code(error) === "INVALID_TOKEN") return { error: RESET_INVALID };
    if (status(error) === 400)
      return {
        fields: { newPassword: keyWith("account.errors.passwordShort", { min: PASSWORD_MIN }) },
      };
    throw error;
  }
};

/**
 * Change the signed-in user's password and sign out every other session.
 * @param form `currentPassword` and `newPassword`.
 * @param deps Auth and the request headers (the session cookie).
 */
export const changePasswordForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const parsed = passwordSchema.safeParse(read(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  try {
    const { user } = await deps.auth.api.changePassword({
      body: { ...parsed.data, revokeOtherSessions: true },
      headers: deps.headers,
    });
    const notice = sendMail(
      passwordChangedMail(
        user.email,
        deps.auth.options.baseURL as string,
        await mailLang(await currentLocale()),
      ),
      { mailer: deps.mailer, db: deps.db },
    );
    if (deps.defer) deps.defer(notice);
    else await notice;
    return { ok: true };
  } catch (error) {
    if (status(error) === 400)
      return { fields: { currentPassword: "account.errors.notYourPassword" } };
    if (status(error) === 401) return { error: ENDED };
    throw error;
  }
};

/**
 * Rename the signed-in user.
 * @param form `name`.
 * @param deps Auth and the request headers.
 */
export const renameForm = async (form: FormData, deps: FormDeps): Promise<FormState> => {
  const parsed = nameSchema.safeParse(read(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  try {
    await deps.auth.api.updateUser({ body: parsed.data, headers: deps.headers });
  } catch (error) {
    if (status(error) === 401) return { error: ENDED };
    throw error;
  }
  return { ok: true, values: parsed.data };
};

/** A session as the security page shows it. Never carries the session token. */
export type SessionRow = {
  id: string;
  current: boolean;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
};

type RawSession = {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: Date | string;
};

const sessionsOf = async ({ auth, headers }: Pick<FormDeps, "auth" | "headers">) => {
  const current = await auth.api.getSession({ headers });
  if (!current) throw new AppError("UNAUTHORIZED");
  const all = (await auth.api.listSessions({ headers })) as RawSession[];
  return { current: current.session.id, all };
};

/**
 * The signed-in user's sessions, current first, without tokens.
 * @param deps Auth and the request headers.
 */
export const listSessions = async (
  deps: Pick<FormDeps, "auth" | "headers">,
): Promise<SessionRow[]> => {
  const { current, all } = await sessionsOf(deps);
  return all
    .map((s) => ({
      id: s.id,
      current: s.id === current,
      userAgent: s.userAgent ?? null,
      ip: s.ipAddress ?? null,
      createdAt: new Date(s.createdAt).toISOString(),
    }))
    .sort(
      (a, b) => Number(b.current) - Number(a.current) || b.createdAt.localeCompare(a.createdAt),
    );
};

/**
 * Sign out one of the user's other sessions, by id. The token never reaches the browser.
 * @param id The session id from listSessions.
 * @param deps Auth and the request headers.
 * @throws AppError NOT_FOUND for an id that is not the user's, or is the current session.
 */
export const revokeSession = async (
  id: string,
  deps: Pick<FormDeps, "auth" | "headers">,
): Promise<void> => {
  const { current, all } = await sessionsOf(deps);
  const target = all.find((s) => s.id === id);
  if (!target || target.id === current) throw new AppError("NOT_FOUND");
  await deps.auth.api.revokeSession({ body: { token: target.token }, headers: deps.headers });
};

/**
 * Sign out the current session: the session row goes, and in a server action nextCookies clears
 * the cookie.
 * @param deps Auth and the request headers.
 */
export const signOut = async (deps: Pick<FormDeps, "auth" | "headers">): Promise<void> => {
  await deps.auth.api.signOut({ headers: deps.headers });
};

/** An API key as the security page shows it: the first characters only. */
export type KeyRow = {
  id: string;
  name: string | null;
  start: string | null;
  enabled: boolean;
  createdAt: string;
};

type RawKey = {
  id: string;
  name?: string | null;
  start?: string | null;
  enabled?: boolean;
  createdAt: Date | string;
};

/**
 * The signed-in user's API keys, newest first.
 * @param deps Auth and the request headers.
 */
export const listKeys = async (deps: Pick<FormDeps, "auth" | "headers">): Promise<KeyRow[]> => {
  const result = (await deps.auth.api.listApiKeys({ headers: deps.headers })) as
    | RawKey[]
    | { apiKeys: RawKey[] };
  const keys = Array.isArray(result) ? result : result.apiKeys;
  return keys
    .map((k) => ({
      id: k.id,
      name: k.name ?? null,
      start: k.start ?? null,
      enabled: k.enabled !== false,
      createdAt: new Date(k.createdAt).toISOString(),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};
