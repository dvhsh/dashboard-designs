/**
 * @file passkeys.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Enrol tokens for registering a passkey without a session, and managing your own
 * passkeys. An account always keeps one way in: its last passkey cannot go while it has no password.
 * @whererun [SERVER]
 */

import { ENROL_TOKEN_BYTES, ENROL_TTL_MS, LAST_METHOD, RECOVER_TTL_MS } from "@/constants/auth";
import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { hashToken } from "@/lib/auth/invites";
import { recordAudit } from "@/lib/db/collections/audit-log";
import { inviteClaims } from "@/lib/db/collections/invites";
import { type EnrolPurpose, passkeyEnrolments } from "@/lib/db/collections/passkey-enrolments";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";

/** What the passkey functions need. `now` is for tests. */
export type PasskeyDeps = { db: Db; auth: Auth; now?: () => Date };

/** A passkey as Security shows it. */
export type PasskeyRow = {
  id: string;
  name: string | null;
  deviceType: string;
  backedUp: boolean;
  createdAt: string;
};

/** The user a passkey is registered to, in the shape the passkey plugin wants. */
export type EnrolUser = { id: string; name: string; displayName: string };

type StoredPasskey = {
  id: string;
  userId: string;
  name?: string | null;
  deviceType: string;
  backedUp: boolean;
  createdAt: Date | string;
};

const INVALID = "This link is not valid. Ask for a new one.";

const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

const TTL: Record<EnrolPurpose, number> = { signup: ENROL_TTL_MS, recover: RECOVER_TTL_MS };

/**
 * Make a one-time enrol token for a user. The token is returned once and never stored.
 * @param userId Whose passkey it registers.
 * @param purpose signup (15 minutes) or recover (1 hour).
 * @param deps Database and clock.
 */
export const issueEnrolment = async (
  userId: string,
  purpose: EnrolPurpose,
  { db, now = () => new Date() }: PasskeyDeps,
): Promise<string> => {
  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(ENROL_TOKEN_BYTES)));
  await db.repo(passkeyEnrolments).insert({
    tokenHash: await hashToken(token),
    userId,
    purpose,
    expiresAt: new Date(now().getTime() + TTL[purpose]).toISOString(),
    usedAt: null,
  });
  return token;
};

const live = async (token: string, { db, now = () => new Date() }: PasskeyDeps) => {
  if (!token) throw new AppError("FORBIDDEN", INVALID);
  const row = await db.repo(passkeyEnrolments).findOne({ tokenHash: await hashToken(token) });
  if (!row || row.usedAt || new Date(row.expiresAt) <= now())
    throw new AppError("FORBIDDEN", INVALID);
  return row;
};

/**
 * The user a live token registers a passkey for. The passkey plugin's `resolveUser`.
 * @param token The token from the sign-up response or the emailed link.
 * @param deps Database, auth and clock.
 * @throws AppError FORBIDDEN when the token is missing, used or expired.
 */
export const resolveEnrolment = async (token: string, deps: PasskeyDeps): Promise<EnrolUser> => {
  const row = await live(token, deps);
  const user = await (await deps.auth.$context).internalAdapter.findUserById(row.userId);
  if (!user) throw new AppError("FORBIDDEN", INVALID);
  return { id: user.id, name: user.email, displayName: user.name || user.email };
};

/**
 * Use a token up. Of two racing uses, one wins (a unique claim); the other is refused.
 * @param token The token.
 * @param deps Database, auth and clock.
 * @returns The user id it was issued for.
 * @throws AppError FORBIDDEN when the token is missing, used or expired.
 */
export const consumeEnrolment = async (token: string, deps: PasskeyDeps): Promise<string> => {
  const row = await live(token, deps);
  const at = (deps.now ?? (() => new Date()))().toISOString();
  try {
    await deps.db.repo(inviteClaims).insert({ key: `enrol:${row.id}`, at });
  } catch (error) {
    if (error instanceof AppError && error.code === "CONFLICT")
      throw new AppError("FORBIDDEN", INVALID);
    throw error;
  }
  await deps.db.repo(passkeyEnrolments).update(row.id, { usedAt: at });
  return row.userId;
};

const claimLock = async (db: Db, key: string): Promise<string> => {
  try {
    return (await db.repo(inviteClaims).insert({ key, at: new Date().toISOString() })).id;
  } catch (error) {
    if (error instanceof AppError && error.code === "CONFLICT")
      throw new AppError("CONFLICT", "Another change is in progress. Try again.");
    throw error;
  }
};

/**
 * Whether a passkey may be removed: never the last one of an account with no password.
 * @param passkeys How many passkeys the account has.
 * @param hasPassword Whether it can sign in with a password.
 */
export const canRemove = (passkeys: number, hasPassword: boolean): boolean =>
  hasPassword || passkeys > 1;

const userOf = (actor: Actor) => {
  if (actor.kind !== "user") throw new AppError("FORBIDDEN");
  return actor;
};

const stored = async (auth: Auth, userId: string): Promise<StoredPasskey[]> =>
  (await auth.$context).adapter.findMany<StoredPasskey>({
    model: "passkey",
    where: [{ field: "userId", value: userId }],
  });

const owned = async (auth: Auth, userId: string, id: string): Promise<StoredPasskey> => {
  const found = (await stored(auth, userId)).find((p) => p.id === id);
  if (!found) throw new AppError("NOT_FOUND");
  return found;
};

/**
 * Whether an account can sign in with a password.
 * @param auth Auth instance.
 * @param userId The account.
 */
export const hasPassword = async (auth: Auth, userId: string): Promise<boolean> =>
  (await (await auth.$context).internalAdapter.findAccounts(userId)).some(
    (account) => account.providerId === "credential" && Boolean(account.password),
  );

/**
 * Your passkeys, oldest first.
 * @param actor A signed-in user.
 * @param deps Auth.
 */
export const listPasskeys = async (actor: Actor, { auth }: PasskeyDeps): Promise<PasskeyRow[]> =>
  (await stored(auth, userOf(actor).id))
    .map((p) => ({
      id: p.id,
      name: p.name ?? null,
      deviceType: p.deviceType,
      backedUp: Boolean(p.backedUp),
      createdAt: new Date(p.createdAt).toISOString(),
    }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/**
 * Rename one of your passkeys.
 * @param actor A signed-in user.
 * @param id The passkey's id.
 * @param name The new label.
 * @param deps Database and auth.
 * @throws AppError NOT_FOUND when it is not yours.
 */
export const renamePasskey = async (
  actor: Actor,
  id: string,
  name: string,
  { db, auth }: PasskeyDeps,
): Promise<void> => {
  const user = userOf(actor);
  await owned(auth, user.id, id);
  await (await auth.$context).adapter.update({
    model: "passkey",
    where: [{ field: "id", value: id }],
    update: { name: name.trim() },
  });
  await recordAudit(db, {
    actorKind: "user",
    actorId: user.id,
    action: "passkey.rename",
    targetType: "passkey",
    targetId: id,
  });
};

/**
 * Remove one of your passkeys, unless it is your last way in.
 * @param actor A signed-in user.
 * @param id The passkey's id.
 * @param deps Database and auth.
 * @throws AppError NOT_FOUND when it is not yours; CONFLICT (LAST_METHOD) when it is the last one
 * and the account has no password.
 */
export const removePasskey = async (
  actor: Actor,
  id: string,
  { db, auth }: PasskeyDeps,
): Promise<void> => {
  const user = userOf(actor);
  await owned(auth, user.id, id);
  // One remove per account at a time (a unique claim), so two at once cannot both pass the
  // last-method check and leave none.
  const lock = await claimLock(db, `passkey-remove:${user.id}`);
  try {
    if (!canRemove((await stored(auth, user.id)).length, await hasPassword(auth, user.id)))
      throw new AppError("CONFLICT", LAST_METHOD);
    await (await auth.$context).adapter.delete({
      model: "passkey",
      where: [{ field: "id", value: id }],
    });
  } finally {
    await db.repo(inviteClaims).remove(lock);
  }
  await recordAudit(db, {
    actorKind: "user",
    actorId: user.id,
    action: "passkey.remove",
    targetType: "passkey",
    targetId: id,
  });
};
