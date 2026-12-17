/**
 * @file cache-scope.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Who a cached read is for. Every "use cache" function under src/lib takes a CacheScope,
 *   so the audience is part of the cache key and one role's or one user's data is never served to
 *   another. User scope carries a keyed hash of the user id, never the id itself.
 * @whererun [SERVER]
 */

/** The audience a cached read belongs to. */
export type CacheScope =
  { kind: "public" } | { kind: "role"; role: string } | { kind: "user"; userKey: string };

/** A read anyone may see, signed in or not. */
export const PUBLIC_SCOPE: CacheScope = { kind: "public" };

/**
 * Scope for a read every holder of a role sees alike.
 * @param role The role name.
 */
export const roleScope = (role: string): CacheScope => ({ kind: "role", role });

const base64url = (bytes: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/**
 * Scope for a read filtered per user. The key is HMAC-SHA256 of the id, so cache keys and logs never
 * hold the id. Web Crypto, so it runs on Node and Workers.
 * @param userId The user's id.
 * @param secret The server secret (BETTER_AUTH_SECRET).
 */
export const userScope = async (userId: string, secret: string): Promise<CacheScope> => {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(`cache-scope:${userId}`));
  return { kind: "user", userKey: base64url(mac) };
};

/** The caller fields a scope reads; an Actor fits. */
export type ScopeCaller = { kind: string; id: string | null; role?: string };

/**
 * Scope for the caller: by role or by user. Signed out, a per-role read is public and a per-user read
 * throws, so it never shares the public entry.
 * @param caller The actor, or null when signed out.
 * @param secret The server secret, for user scope.
 * @param per Whether the read differs per role or per user.
 * @throws When signed out or with no id (user scope), or with no role (role scope).
 */
export const scopeOf = async (
  caller: ScopeCaller | null,
  secret: string,
  per: "role" | "user",
): Promise<CacheScope> => {
  if (!caller) {
    if (per === "user") throw new Error("no cache scope: a per-user read while signed out");
    return PUBLIC_SCOPE;
  }
  if (per === "user") {
    if (!caller.id) throw new Error("no cache scope: caller has no user id");
    return userScope(caller.id, secret);
  }
  if (!caller.role) throw new Error("no cache scope: caller has no role");
  return roleScope(caller.role);
};
