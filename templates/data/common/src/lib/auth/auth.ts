/**
 * @file auth.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The better-auth instance: the sign-in methods SIGN_IN turns on (password, passkey),
 * roles, API keys, Redis-backed sessions, password reset and optional email verification through
 * the app's mailer.
 * @whererun [SERVER]
 */

import { apiKey } from "@better-auth/api-key";
import { passkey } from "@better-auth/passkey";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { after } from "next/server";
import { REQUIRE_EMAIL_VERIFICATION, SIGN_IN, type SignInMethods } from "@/constants/auth";
import { RESET_TTL_SECONDS, VERIFY_TTL_SECONDS } from "@/constants/mail";
import { PWA_APP } from "@/constants/pwa";
import { consumeEnrolment, resolveEnrolment } from "@/lib/auth/passkeys";
import { ac, ROLES } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { authDatabase, migrateAuth } from "@/lib/db/adapter";
import { recordAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { databaseUrl, shareConnections } from "@/lib/db/url";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { errorResponse } from "@/lib/http/respond";
import type { Kv } from "@/lib/kv";
import { getKv } from "@/lib/kv-store";
import { getMailer } from "@/lib/mail";
import { passwordChangedMail, resetLink, resetPasswordMail, verifyMail } from "@/lib/mail/messages";
import { type Mail, sendMail } from "@/lib/mail/send";
import type { Mailer } from "@/lib/mail/types";

/** The header an API key travels in. */
export const API_KEY_HEADER = "x-api-key";

/** Every key starts with this, so leaked keys are easy to spot and scan for. */
export const API_KEY_PREFIX = "dk_";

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
  /** Sign-in refuses unverified emails. Defaults to REQUIRE_EMAIL_VERIFICATION. */
  requireVerification?: boolean;
  /** Which sign-in methods are on. Defaults to SIGN_IN. */
  signIn?: SignInMethods;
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
  requireVerification = REQUIRE_EMAIL_VERIFICATION,
  signIn = SIGN_IN,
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
        if (!mailDb) throw new AppError("FORBIDDEN");
        return resolveEnrolment(context ?? "", { db: await mailDb(), auth: self() });
      },
      afterVerification: async ({ ctx, user, context }) => {
        const session = ctx.context.session;
        const db = mailDb ? await mailDb() : undefined;
        if (!session) {
          if (!db) throw new AppError("FORBIDDEN");
          const userId = await consumeEnrolment(context ?? "", { db, auth: self() });
          if (userId !== user.id) throw new AppError("FORBIDDEN");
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
  const instance = betterAuth({
    database,
    secret,
    baseURL,
    secondaryStorage: storage(kv),
    // The passkey plugin always loads (its table and types stay put); with SIGN_IN.passkey off its
    // endpoints answer 404, for HTTP and server calls alike.
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!signIn.passkey && ctx.path.startsWith("/passkey/")) throw new APIError("NOT_FOUND");
      }),
    },
    advanced: background ? { backgroundTasks: { handler: background } } : undefined,
    // Sessions also live in the database, so a Redis flush does not sign everyone out.
    session: { storeSessionInDatabase: true },
    // better-auth's public sign-up endpoint is off: every account is made server-side by
    // registerAccount (src/lib/auth/invites.ts), which applies OPEN_SIGNUP, invites and bootstrap.
    emailAndPassword: {
      enabled: signIn.password,
      disableSignUp: true,
      requireEmailVerification: requireVerification,
      resetPasswordTokenExpiresIn: RESET_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) =>
        mail(resetPasswordMail(user.email, resetLink(baseURL, token))),
      // better-auth awaits this hook, so the notice goes to the background like the reset email.
      onPasswordReset: async ({ user }) => {
        const notice = mail(passwordChangedMail(user.email, baseURL));
        if (background) background(notice);
        else await notice;
      },
    },
    emailVerification: {
      sendVerificationEmail: ({ user, url }) => mail(verifyMail(user.email, url)),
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
      // Last: lets server actions that sign in set cookies.
      nextCookies(),
    ],
  });
  // The passkey hooks run after the instance exists; they need it for the enrol token lookup.
  const self = () => instance as unknown as Auth;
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
