/**
 * @file keys.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Service keys for scripts, agents and MCP: scoped, never wider than their creator, audited.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { can, grantable, type Permission, toStatements } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";

/** What a new key needs. */
export type NewKey = {
  name: string;
  permissions: Permission[];
  /** Seconds until it expires; omit for a key that lasts until revoked. */
  expiresIn?: number;
};

/** A new key. `key` is shown once and never stored in plain text. */
export type CreatedKey = { id: string; key: string; start: string | null };

/** The auth and database a key operation runs against. */
export type KeyDeps = { auth: Auth; db: Db };

const asUser = (actor: Actor, permission: Permission): Extract<Actor, { kind: "user" }> => {
  if (actor.kind !== "user") throw new AppError("FORBIDDEN", "Only a signed-in user can do that.");
  if (!can(actor, permission)) throw new AppError("FORBIDDEN");
  return actor;
};

/**
 * Create a key for the actor. A key's permissions are checked against its creator here, once.
 * @param actor The signed-in user creating it.
 * @param input Name, permissions and expiry.
 * @param deps Auth and database.
 * @throws AppError FORBIDDEN when the actor is not a user or asks for more than they hold.
 */
export const createServiceKey = async (
  actor: Actor,
  { name, permissions, expiresIn }: NewKey,
  { auth, db }: KeyDeps,
): Promise<CreatedKey> => {
  const user = asUser(actor, "apiKey:create");
  if (!grantable(user, permissions))
    throw new AppError("FORBIDDEN", "A key cannot hold permissions you do not have.");
  const created = await auth.api.createApiKey({
    body: { name, permissions: toStatements(permissions), userId: user.id, expiresIn },
  });
  await recordAudit(db, {
    actorKind: "user",
    actorId: user.id,
    action: "apiKey.create",
    targetType: "apiKey",
    targetId: created.id,
    after: { name, permissions },
  });
  return { id: created.id, key: created.key, start: created.start };
};

/**
 * Disable one of the actor's own keys. Its record stays, for the audit trail.
 * @param actor The signed-in user who owns the key.
 * @param keyId The key's id.
 * @param deps Auth and database.
 */
export const revokeServiceKey = async (
  actor: Actor,
  keyId: string,
  { auth, db }: KeyDeps,
): Promise<void> => {
  const user = asUser(actor, "apiKey:revoke");
  await auth.api.updateApiKey({ body: { keyId, userId: user.id, enabled: false } });
  await recordAudit(db, {
    actorKind: "user",
    actorId: user.id,
    action: "apiKey.revoke",
    targetType: "apiKey",
    targetId: keyId,
  });
};
