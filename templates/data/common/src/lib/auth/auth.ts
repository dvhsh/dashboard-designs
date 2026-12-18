/**
 * @file auth.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The better-auth instance: the sign-in methods SIGN_IN turns on (password, passkey,
 * magic link, TOTP), roles, API keys, Redis-backed sessions, password reset and optional email verification through
 * the app's mailer.
 * @whererun [SERVER]
 */

import { apiKey } from "@better-auth/api-key";
import { passkey } from "@better-auth/passkey";
import { type BetterAuthOptions, type BetterAuthPlugin, betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, magicLink, organization, twoFactor } from "better-auth/plugins";
import { after } from "next/server";
import {
  BACKUP_CODES,
  MAGIC_LINK_TTL_MS,
  REQUIRE_EMAIL_VERIFICATION,
  SIGN_IN,
  type SignInMethods,
  TOTP_REQUIRED,
  TRUST_DEVICE_DAYS,
  totpRequired,
} from "@/constants/auth";
import { RESET_TTL_SECONDS, VERIFY_TTL_SECONDS } from "@/constants/mail";
import { PWA_APP } from "@/constants/pwa";
import { currentLocale } from "@/i18n/current-locale";
import { localePath } from "@/i18n/routing";
import { purgeAccountData } from "@/lib/account/purge";
import { consumeEnrolment, resolveEnrolment } from "@/lib/auth/passkeys";
import { ac, ROLES } from "@/lib/auth/permissions";
import { captchaConfig } from "@/lib/captcha/config";
import { getDb } from "@/lib/db";
import { authDatabase, migrateAuth } from "@/lib/db/adapter";
import { recordAudit } from "@/lib/db/collections/audit-log";
import { purgeWorkspaceData } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { databaseUrl, shareConnections } from "@/lib/db/url";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { clientIpHeader } from "@/lib/http/client-ip";
import { errorResponse } from "@/lib/http/respond";
import type { Kv } from "@/lib/kv";
import { getKv } from "@/lib/kv-store";
import { getMailer } from "@/lib/mail";
import {
  changeEmailMail,
  magicLinkMail,
  passwordChangedMail,
  resetLink,
  resetPasswordMail,
  verifyMail,
  workspaceInviteMail,
} from "@/lib/mail/messages";
import { type Mail, sendMail } from "@/lib/mail/send";
import { mailLang } from "@/lib/mail/text";
import type { Mailer } from "@/lib/mail/types";
import { reportError } from "@/lib/observability/report-error";
import { storage as fileStorage } from "@/lib/storage";

/** The header an API key travels in. */
export const API_KEY_HEADER = "x-api-key";

/** Every key starts with this, so leaked keys are easy to spot and scan for. */
export const API_KEY_PREFIX = "dk_";

/** better-auth's own passkey management endpoints; passkeys.ts does these instead. */
const PASSKEY_MANAGED = new Set([
  "/passkey/delete-passkey",
  "/passkey/update-passkey",
  "/passkey/list-user-passkeys",
]);

/** Password endpoints that stay off with SIGN_IN.password off. */
/** Requests the captcha-checked forms make; over HTTP they would skip the check. */
const CAPTCHA_PATHS = new Set(["/sign-in/email", "/request-password-reset", "/forget-password"]);

const PASSWORD_PATHS = new Set([
  "/request-password-reset",
  "/forget-password",
  "/reset-password",
  "/change-password",
  "/set-password",
]);

/** Two-factor endpoints that change the account, and what the audit log calls each. */
const TWO_FACTOR_AUDIT: Record<string, string> = {
  "/two-factor/verify-totp": "2fa.enable",
  "/two-factor/disable": "2fa.disable",
  "/two-factor/generate-backup-codes": "2fa.backup-regenerate",
  "/two-factor/verify-backup-code": "2fa.backup-used",
};

/**
 * What an account the TOTP policy holds may still call: its session, signing in or out, and TOTP
 * setup. Everything else answers 403 until TOTP is on.
 */
const HELD_PATHS = new Set([
  "/get-session",
  "/sign-out",
  "/two-factor/enable",
  "/two-factor/verify-totp",
  "/two-factor/get-totp-uri",
]);
const HELD_PREFIXES = [
  "/sign-in/",
  "/magic-link/verify",
  "/passkey/generate-authenticate-options",
  "/passkey/verify-authentication",
];

const heldMayCall = (path: string): boolean =>
  HELD_PATHS.has(path) || HELD_PREFIXES.some((prefix) => path.startsWith(prefix));

/** verify-totp calls that turn TOTP on (a signed-in account that had it off), per request. */
const ENABLING = new WeakMap<object, boolean>();

/** A refused enrol token, as better-auth reports errors (403, not a 500). */
const forbidden = () => new APIError("FORBIDDEN", { message: "account.errors.linkInvalid" });

const METHODS = new WeakMap<object, SignInMethods>();

/**
 * The sign-in methods an auth instance was built with.
 * @param auth An instance from {@link createAuth}.
 */
export const signInMethods = (auth: Auth): SignInMethods => METHODS.get(auth) ?? SIGN_IN;

/** What {@link createAuth} needs; {@link getAuth} fills it from env. */
export type AuthConfig = {
  database: BetterAuthOptions["database"];
  secret: string;
  baseURL: string;
  /** Session cache and better-auth's own rate limits. */
  kv: Kv;
  /** Sends reset, verification and password-changed emails. */
  mailer: Mailer;
  /**
   * The app database: mail sends are audited in it, and passkey enrol tokens live in it. Unset:
   * mail is not audited, and a passkey can only be added with a session (tests).
   */
  mailDb?: () => Promise<Db>;
  /**
   * Runs a send after the response, so forgot-password answers as fast for an unknown email as
   * for a real one. Unset: sends are awaited (tests).
   */
  background?: (task: Promise<unknown>) => void;
  /** Removes the app's own data for a deleted account (purgeAccountData). */
  purge?: (userId: string) => Promise<void>;
  /** Removes a gone workspace's own data (purgeWorkspaceData). */
  purgeOrg?: (orgId: string) => Promise<void>;
  /** Sign-in refuses unverified emails. Defaults to REQUIRE_EMAIL_VERIFICATION. */
  requireVerification?: boolean;
  /** Which sign-in methods are on. Defaults to SIGN_IN. */
  signIn?: SignInMethods;
  /** Captcha is on: sign-in and reset requests come only through the forms, which check it. */
  captcha?: boolean;
};

/**
 * better-auth's secondary storage on the app's Kv.
 * @param kv The Kv to store in.
 */
const storage = (kv: Kv): NonNullable<BetterAuthOptions["secondaryStorage"]> => ({
  get: (key) => kv.get(key),
  getAndDelete: (key) => kv.take(key),
  increment: (key, ttl) => kv.incrBy(key, 1, ttl),
  set: (key, value, ttl) => kv.set(key, value, ttl),
  delete: (key) => kv.del(key),
});

/**
 * Build an auth instance.
 * @param config Database, secret, base URL, Kv, mailer and the verification switch.
 */
export const createAuth = ({
  database,
  secret,
  baseURL,
  kv,
  mailer,
  mailDb,
  background,
  purge,
  purgeOrg,
  requireVerification = REQUIRE_EMAIL_VERIFICATION,
  signIn = SIGN_IN,
  captcha = false,
}: AuthConfig) => {
  const mail = async (message: Mail): Promise<void> => {
    await sendMail(message, { mailer, db: mailDb ? await mailDb() : undefined });
  };
  // Built here, not inline in the options, so better-auth infers the passkey endpoints' types.
  const passkeys = passkey({
    rpID: new URL(baseURL).hostname,
    rpName: PWA_APP.name,
    origin: baseURL,
    registration: {
      // Without a session, only an enrol token (password-less sign-up, a recovery link) can
      // name the account: never an email or id from the browser.
      requireSession: false,
      resolveUser: async ({ context }) => {
        if (!mailDb) throw forbidden();
        return resolveEnrolment(context ?? "", { db: await mailDb(), auth: self() }).catch(
          (error: unknown) => {
            throw error instanceof AppError ? forbidden() : error;
          },
        );
      },
      afterVerification: async ({ ctx, user, context }) => {
        const session = ctx.context.session;
        const db = mailDb ? await mailDb() : undefined;
        if (!session) {
          if (!db) throw forbidden();
          const userId = await consumeEnrolment(context ?? "", { db, auth: self() }).catch(
            (error: unknown) => {
              throw error instanceof AppError ? forbidden() : error;
            },
          );
          if (userId !== user.id) throw forbidden();
        }
        if (db)
          await recordAudit(db, {
            actorKind: "user",
            actorId: user.id,
            action: "passkey.add",
            targetType: "user",
            targetId: user.id,
          });
      },
    },
  });
  // Built here for the same reason as the passkey plugin.
  const twoFactors = twoFactor({
    issuer: PWA_APP.name,
    backupCodeOptions: { amount: BACKUP_CODES },
    trustDeviceMaxAge: TRUST_DEVICE_DAYS * 24 * 60 * 60,
  });
  const [challenge] = twoFactors.hooks.after;
  // Without it a magic link would skip TOTP: fail at startup, not open, if better-auth changes.
  if (!challenge) throw new Error("better-auth twoFactor has no sign-in hook to reuse");
  // A magic link is one factor: better-auth's TOTP challenge covers password sign-in only, so the
  // same handler runs after /magic-link/verify, then the browser goes to /verify-2fa.
  const magicLinkChallenge = {
    id: "magic-link-two-factor",
    hooks: {
      after: [
        {
          matcher: (context: { path?: string }) => context.path === "/magic-link/verify",
          handler: createAuthMiddleware(async (ctx) => {
            if (!ctx.context.newSession?.user.twoFactorEnabled) return;
            // Called inside this hook, its cookies come back in its result, not on ctx.
            const ran = (await challenge.handler(ctx)) as { headers?: Headers | null };
            if (ctx.context.newSession) {
              // A trusted device: signed in. Pass on its rotated trust cookie, or the old one
              // points at a deleted row and every later sign-in asks again.
              for (const cookie of ran.headers?.getSetCookie() ?? [])
                ctx.context.responseHeaders?.append("set-cookie", cookie);
              return;
            }
            const headers = new Headers(ran.headers ?? undefined);
            headers.set("location", new URL("/verify-2fa", baseURL).toString());
            throw new APIError("FOUND", undefined, headers);
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
  const magicLinks = magicLink({
    expiresIn: MAGIC_LINK_TTL_MS / 1000,
    storeToken: "hashed",
    // A link never makes an account: registerAccount does (bootstrap, invite, open sign-up).
    disableSignUp: true,
    sendMagicLink: async ({ email, url }) => {
      const send = mail(magicLinkMail(email, url, await mailLang(await currentLocale())));
      if (background) background(send);
      else await send;
    },
  });
  const instance = betterAuth({
    database,
    secret,
    baseURL,
    secondaryStorage: storage(kv),
    user: {
      // A confirmed address must approve its own replacement, so a stolen session cannot move the
      // account; the new address is then verified. A never-confirmed address still verifies the new one.
      changeEmail: {
        enabled: true,
        updateEmailWithoutVerification: false,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }) =>
          mail(
            changeEmailMail(user.email, { url, newEmail }, await mailLang(await currentLocale())),
          ),
      },
      deleteUser: {
        enabled: true,
        // The last admin cannot leave: nobody could manage the app. Roles may be comma lists.
        beforeDelete: async (user) => {
          const ctx = await instance.$context;
          const role = (r: unknown) =>
            String(r ?? "")
              .split(",")
              .map((x) => x.trim());
          // An owner of a workspace that others still use must hand it over first.
          const owned = await ctx.adapter.findMany<{ organizationId: string; role: string }>({
            model: "member",
            where: [{ field: "userId", value: user.id }],
          });
          for (const m of owned.filter((x) => role(x.role).includes("owner"))) {
            const everyone = await ctx.adapter.findMany<{ userId: string; role: string }>({
              model: "member",
              where: [{ field: "organizationId", value: m.organizationId }],
            });
            const others = everyone.filter((x) => x.userId !== user.id);
            // Others still use it and none of them owns it: it would be left without an owner.
            if (others.length > 0 && !others.some((x) => role(x.role).includes("owner")))
              throw new APIError("FORBIDDEN", { message: "workspaces.errors.ownerLeft" });
          }
          if (!role((user as { role?: unknown }).role).includes("admin")) return;
          const maybe = await ctx.adapter.findMany<{ id: string; role?: string }>({
            model: "user",
            where: [{ field: "role", operator: "contains", value: "admin" }],
          });
          if (maybe.filter((u) => role(u.role).includes("admin")).length <= 1)
            throw new APIError("FORBIDDEN", { message: "account.errors.lastAdmin" });
        },
        // Only once the user row is gone: a failed delete must leave the account whole.
        // better-auth removes sessions and accounts; tables without a foreign-key cascade (Mongo)
        // keep keys, passkeys and two-factor rows, so they go here. A failure is reported with
        // the user id for a manual sweep, and the deletion stands.
        afterDelete: async (user) => {
          const ctx = await instance.$context;
          const owned: [string, string][] = [
            ["apikey", "referenceId"],
            ["apikey", "userId"],
            ["passkey", "userId"],
            ["twoFactor", "userId"],
          ];
          // Workspaces: one this person was alone in goes, with its data; elsewhere only their
          // membership goes.
          const memberships = await ctx.adapter.findMany<{ organizationId: string }>({
            model: "member",
            where: [{ field: "userId", value: user.id }],
          });
          for (const m of memberships) {
            const count = await ctx.adapter.count({
              model: "member",
              where: [{ field: "organizationId", value: m.organizationId }],
            });
            if (count > 1) continue;
            await Promise.all([
              ctx.adapter.deleteMany({
                model: "invitation",
                where: [{ field: "organizationId", value: m.organizationId }],
              }),
              ctx.adapter.delete({
                model: "organization",
                where: [{ field: "id", value: m.organizationId }],
              }),
              purgeOrg?.(m.organizationId),
            ]).catch((error: unknown) =>
              reportError("error", error, {
                area: "account",
                step: "purge-workspace",
                orgId: m.organizationId,
              }),
            );
          }
          owned.push(["member", "userId"]);
          for (const [model, field] of owned)
            await ctx.adapter
              .deleteMany({ model, where: [{ field, value: user.id }] })
              .catch((error: unknown) =>
                reportError("warn", error, {
                  area: "account",
                  step: `purge-${model}`,
                  userId: user.id,
                }),
              );
          await purge?.(user.id).catch((error: unknown) =>
            reportError("error", error, { area: "account", step: "purge", userId: user.id }),
          );
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // The passkey plugin always loads (its table and types stay put); off, its endpoints 404.
        if (!signIn.passkey && ctx.path.startsWith("/passkey/")) throw new APIError("NOT_FOUND");
        // An account the TOTP policy holds may only set TOTP up (and sign in or out): not
        // better-auth's admin, password, session or key endpoints, nor the forms that call them.
        if ((signIn.totp === "admins" || signIn.totp === "required") && !heldMayCall(ctx.path)) {
          const session = await getSessionFromCtx(ctx);
          const user = session?.user as { role?: string | null; twoFactorEnabled?: boolean | null };
          if (session && totpRequired(signIn.totp, user.role ?? "user") && !user.twoFactorEnabled)
            throw new APIError("FORBIDDEN", { message: TOTP_REQUIRED });
        }
        if (ctx.path === "/two-factor/verify-totp") {
          const session = await getSessionFromCtx(ctx);
          ENABLING.set(ctx.context, Boolean(session && !session.user.twoFactorEnabled));
        }
        if (!signIn.totp && ctx.path.startsWith("/two-factor/")) throw new APIError("NOT_FOUND");
        if (
          (!signIn.magicLink && ctx.path.startsWith("/magic-link/")) ||
          // Asked for only through magicLinkForm (server-side), which caps mails per address and
          // answers the same for every email; the plugin's own HTTP endpoint would do neither.
          (ctx.path === "/sign-in/magic-link" && (!signIn.magicLink || ctx.request))
        )
          throw new APIError("NOT_FOUND");
        // Captcha on: the forms check the token, so better-auth's own HTTP endpoints for the same
        // requests would let a bot skip it. Server calls (no ctx.request) still pass.
        if (captcha && ctx.request && CAPTCHA_PATHS.has(ctx.path)) throw new APIError("NOT_FOUND");
        // Passkeys are listed, renamed and removed by passkeys.ts, which audits and keeps the
        // last way in; better-auth's own endpoints for that would skip both.
        if (PASSKEY_MANAGED.has(ctx.path)) throw new APIError("NOT_FOUND");
        // Passwords off: no reset mail, and no way to give a passkey-only account a password.
        if (!signIn.password && PASSWORD_PATHS.has(ctx.path)) throw new APIError("NOT_FOUND");
        // A policy that requires TOTP for this account keeps it on.
        if (ctx.path === "/two-factor/disable") {
          const session = await getSessionFromCtx(ctx);
          const role = (session?.user as { role?: string | null } | undefined)?.role ?? "user";
          if (session && totpRequired(signIn.totp, role))
            throw new APIError("FORBIDDEN", {
              message: "account.errors.twoFactorRequired",
            });
        }
        // requireSession is off for enrol tokens, which also drops the plugin's fresh-session
        // check; a signed-in add keeps it, so an old stolen cookie cannot plant a passkey.
        if (ctx.path === "/passkey/generate-register-options") {
          const session = await getSessionFromCtx(ctx);
          const freshAge = ctx.context.sessionConfig.freshAge * 1000;
          if (session && Date.now() - new Date(session.session.createdAt).getTime() > freshAge)
            throw new APIError("FORBIDDEN", { message: "account.errors.signInAgain" });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        const action = TWO_FACTOR_AUDIT[ctx.path];
        if (!action || !mailDb) return;
        const returned = ctx.context.returned;
        if (returned instanceof Error || (returned instanceof Response && !returned.ok)) return;
        // verify-totp also answers a sign-in challenge, and runs again on an account already on;
        // only a signed-in confirm of an account with TOTP off turns it on.
        if (action === "2fa.enable" && !ENABLING.get(ctx.context)) return;
        const userId = (ctx.context.newSession ?? ctx.context.session)?.user.id;
        if (!userId) return;
        await recordAudit(await mailDb(), {
          actorKind: "user",
          actorId: userId,
          action,
          targetType: "user",
          targetId: userId,
        });
      }),
    },
    // With verification on, no session for an unconfirmed email, whatever the method: passkey
    // sign-in does not check it itself. A new session opens the person's oldest workspace, so
    // signing in again does not land on "choose a workspace" when they belong to one.
    databaseHooks: {
      session: {
        create: {
          // The return type is spelled out: inferring it through self() would loop.
          before: async (session): Promise<{ data: Record<string, unknown> } | undefined> => {
            const context = await self().$context;
            if (requireVerification) {
              const user = await context.internalAdapter.findUserById(session.userId);
              if (!user?.emailVerified)
                throw new APIError("FORBIDDEN", { message: "account.errors.confirmEmail" });
            }
            if ((session as { activeOrganizationId?: string | null }).activeOrganizationId) return;
            const [first] = await context.adapter.findMany<{ organizationId: string }>({
              model: "member",
              where: [{ field: "userId", value: session.userId }],
              sortBy: { field: "createdAt", direction: "asc" },
              limit: 1,
            });
            return first
              ? { data: { ...session, activeOrganizationId: first.organizationId } }
              : undefined;
          },
        },
      },
    },
    advanced: {
      // better-auth's own rate limits default to X-Forwarded-For, which a caller can set or pad:
      // key them on the header the proxy overwrites, as the app's limits do.
      ipAddress: { ipAddressHeaders: [clientIpHeader()] },
      ...(background ? { backgroundTasks: { handler: background } } : {}),
    },
    // Sessions also live in the database, so a Redis flush does not sign everyone out.
    // No cookie cache: a revoked session (password change, sign-out elsewhere) must end at once.
    session: { storeSessionInDatabase: true },
    // better-auth's public sign-up endpoint is off: every account is made server-side by
    // registerAccount (src/lib/auth/invites.ts), which applies OPEN_SIGNUP, invites and bootstrap.
    emailAndPassword: {
      enabled: signIn.password,
      disableSignUp: true,
      requireEmailVerification: requireVerification,
      resetPasswordTokenExpiresIn: RESET_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        const lang = await mailLang(await currentLocale());
        await mail(resetPasswordMail(user.email, resetLink(baseURL, token, lang.locale), lang));
      },
      // better-auth awaits this hook, so the notice goes to the background like the reset email.
      onPasswordReset: async ({ user }) => {
        const notice = mail(
          passwordChangedMail(user.email, baseURL, await mailLang(await currentLocale())),
        );
        if (background) background(notice);
        else await notice;
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) =>
        mail(verifyMail(user.email, url, await mailLang(await currentLocale()))),
      // signInForm sends a fresh link to a blocked sign-in, capped per address (MAIL_TO_LIMIT).
      sendOnSignIn: false,
      autoSignInAfterVerification: true,
      expiresIn: VERIFY_TTL_SECONDS,
    },
    plugins: [
      admin({ ac, roles: ROLES, defaultRole: "user", adminRoles: ["admin"] }),
      // The plugin's own per-key limit defaults to 10 uses a day; defineRoute limits instead.
      apiKey({
        apiKeyHeaders: API_KEY_HEADER,
        defaultPrefix: API_KEY_PREFIX,
        rateLimit: { enabled: false },
      }),
      passkeys,
      twoFactors,
      // Workspaces: members with owner, admin or member roles, email invitations, and the active
      // workspace on the session (dashboard-workspaces). Teams stay off.
      organization({
        invitationExpiresIn: 7 * 24 * 60 * 60,
        organizationLimit: 10,
        // A deleted workspace takes its own data (projects, webhooks, jobs) with it.
        organizationHooks: {
          afterDeleteOrganization: async ({ organization: org }) => {
            await purgeOrg?.(org.id);
          },
        },
        sendInvitationEmail: async ({ email, id, organization: org, inviter }) => {
          const lang = await mailLang(await currentLocale());
          await mail(
            workspaceInviteMail(
              email,
              {
                url: new URL(
                  localePath(lang.locale, `/workspace-invite?id=${encodeURIComponent(id)}`),
                  baseURL,
                ).toString(),
                workspace: org.name,
                inviter: inviter.user.name || inviter.user.email,
              },
              lang,
            ),
          );
        },
      }),
      magicLinks,
      magicLinkChallenge,
      // Last: lets server actions that sign in set cookies.
      nextCookies(),
    ],
  });
  // The passkey hooks run after the instance exists; they need it for the enrol token lookup.
  const self = () => instance as unknown as Auth;
  METHODS.set(instance, signIn);
  return instance;
};

/** An auth instance. */
export type Auth = ReturnType<typeof createAuth>;

const store = globalThis as typeof globalThis & {
  __auth?: Promise<Auth>;
  __authMigrated?: Promise<void>;
};

const buildAuth = (): Auth =>
  createAuth({
    database: authDatabase(databaseUrl()),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.APP_URL,
    kv: getKv(),
    mailer: getMailer(),
    mailDb: getDb,
    background: (task) => after(task),
    purgeOrg: async (orgId) => purgeWorkspaceData(await getDb(), orgId),
    purge: async (userId) => purgeAccountData(userId, { db: await getDb(), storage: fileStorage }),
    captcha: captchaConfig() !== null,
  });

/** Migrate once per process; a failure is forgotten so the next call retries. */
const migrateOnce = (auth: Auth): Promise<void> => {
  store.__authMigrated ??= migrateAuth(auth.options).catch((error: unknown) => {
    store.__authMigrated = undefined;
    throw error;
  });
  return store.__authMigrated;
};

/**
 * The app's auth, tables migrated before first use. A failure is forgotten, so the next call
 * retries.
 * @param share One instance per process. False builds one per call, for database clients a
 *   Worker ties to a single request (Postgres through Hyperdrive); migrations still run once.
 */
export const getAuth = (share: boolean = shareConnections()): Promise<Auth> => {
  if (!share) {
    const auth = buildAuth();
    return migrateOnce(auth).then(() => auth);
  }
  store.__auth ??= (async () => {
    const auth = buildAuth();
    await migrateOnce(auth);
    return auth;
  })().catch((error: unknown) => {
    store.__auth = undefined;
    throw error;
  });
  return store.__auth;
};

/** better-auth's API key writes: keys.ts does these, with an audit entry. */
const KEY_WRITES = /\/api-key\/(?:create|update|delete)/;

/** The path as a router would match it: decoded, lower case. Undecodable paths stay raw. */
const decodedPath = (url: string): string => {
  const path = new URL(url).pathname;
  try {
    return decodeURIComponent(path).toLowerCase();
  } catch {
    return path.toLowerCase();
  }
};

/**
 * The /api/auth/[...all] handler. API keys are created, changed and revoked only through
 * keys.ts, which audits them, so better-auth's own HTTP endpoints for that answer 404.
 * @param auth The auth instance; the app's by default.
 */
export const authRoute =
  (auth: () => Promise<Pick<Auth, "handler">> = getAuth) =>
  async (request: Request): Promise<Response> =>
    KEY_WRITES.test(decodedPath(request.url))
      ? errorResponse(new AppError("NOT_FOUND"))
      : (await auth()).handler(request);
