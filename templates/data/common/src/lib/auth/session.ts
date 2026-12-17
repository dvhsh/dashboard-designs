/**
 * @file session.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Who is calling: session cookie or API key. requireUser throws; requirePageUser redirects.
 * @whererun [SERVER]
 */

import type { Route } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Actor } from "@/lib/auth/actor";
import { API_KEY_HEADER, type Auth, getAuth } from "@/lib/auth/auth";
import { AppError } from "@/lib/errors";
import { safeNext } from "@/utils/safe-next";

/** The admin plugin's fields on a user. */
type Owner = { role?: string | null; banned?: boolean | null; banExpires?: Date | null };

const isBanned = (user: Owner): boolean =>
  user.banned === true && (!user.banExpires || new Date(user.banExpires) > new Date());

/**
 * The actor behind a request. An `x-api-key` header wins over a cookie; a bad key is no actor
 * at all, never a fall-back to the cookie.
 * @param requestHeaders The request's headers.
 * @param auth Auth instance.
 */
export const actorFrom = async (requestHeaders: Headers, auth: Auth): Promise<Actor | null> => {
  const key = requestHeaders.get(API_KEY_HEADER);
  if (key) {
    const result = await auth.api.verifyApiKey({ body: { key } });
    if (!result.valid || !result.key) return null;
    // The plugin never looks at the owner: a banned or deleted owner's keys must stop too.
    const owner = (await (
      await auth.$context
    ).internalAdapter.findUserById(result.key.referenceId)) as Owner | null;
    if (!owner || isBanned(owner)) return null;
    return {
      kind: "apiKey",
      id: result.key.id,
      userId: result.key.referenceId,
      role: owner.role ?? "user",
      permissions: result.key.permissions ?? {},
    };
  }
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return null;
  return { kind: "user", id: session.user.id, role: session.user.role ?? "user" };
};

/** Where requireUser and requirePageUser read the request; injectable for tests. */
export type SessionDeps = {
  headers: () => Promise<Headers>;
  auth: () => Promise<Auth>;
};

const defaults: SessionDeps = { headers, auth: getAuth };

/**
 * The signed-in user, for server actions and route code.
 * @param deps Overrides for tests.
 * @throws AppError UNAUTHORIZED when nobody is signed in.
 */
export const requireUser = async (
  deps: SessionDeps = defaults,
): Promise<Extract<Actor, { kind: "user" }>> => {
  const actor = await actorFrom(await deps.headers(), await deps.auth());
  if (actor?.kind !== "user") throw new AppError("UNAUTHORIZED");
  return actor;
};

/**
 * The signed-in user, for pages. The proxy's cookie check is only a hint: this is the real one.
 * @param next Path to come back to after signing in.
 * @param deps Overrides for tests.
 */
export const requirePageUser = async (
  next: string,
  deps: SessionDeps = defaults,
): Promise<Extract<Actor, { kind: "user" }>> => {
  try {
    return await requireUser(deps);
  } catch (error) {
    if (error instanceof AppError && error.code === "UNAUTHORIZED")
      // The app owns its sign-in page; typed routes cannot see it until the app adds it.
      redirect(`/sign-in?next=${encodeURIComponent(safeNext(next))}` as Route);
    throw error;
  }
};
