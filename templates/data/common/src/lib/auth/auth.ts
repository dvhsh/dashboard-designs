/**
 * @file auth.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The better-auth instance: email and password, roles, API keys, Redis-backed sessions.
 * @whererun [SERVER]
 */

import { apiKey } from "@better-auth/api-key";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { ac, ROLES } from "@/lib/auth/permissions";
import { authDatabase, migrateAuth } from "@/lib/db/adapter";
import { databaseUrl, shareConnections } from "@/lib/db/url";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { errorResponse } from "@/lib/http/respond";
import type { Kv } from "@/lib/kv";
import { getKv } from "@/lib/kv-store";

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
 * Build an auth instance. Email verification and password reset need a mailer and stay off
 * until the app adds one.
 * @param config Database, secret, base URL and Kv.
 */
export const createAuth = ({ database, secret, baseURL, kv }: AuthConfig) =>
  betterAuth({
    database,
    secret,
    baseURL,
    secondaryStorage: storage(kv),
    // Sessions also live in the database, so a Redis flush does not sign everyone out.
    session: { storeSessionInDatabase: true },
    // better-auth's public sign-up endpoint is off: every account is made server-side by
    // registerAccount (src/lib/auth/invites.ts), which applies OPEN_SIGNUP, invites and bootstrap.
    emailAndPassword: { enabled: true, disableSignUp: true },
    plugins: [
      admin({ ac, roles: ROLES, defaultRole: "user", adminRoles: ["admin"] }),
      // The plugin's own per-key limit defaults to 10 uses a day; defineRoute limits instead.
      apiKey({
        apiKeyHeaders: API_KEY_HEADER,
        defaultPrefix: API_KEY_PREFIX,
        rateLimit: { enabled: false },
      }),
      // Last: lets server actions that sign in set cookies.
      nextCookies(),
    ],
  });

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
