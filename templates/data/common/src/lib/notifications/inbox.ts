/**
 * @file inbox.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A person's notifications and email settings. Every function works on the caller's own rows only.
 * @whererun [SERVER]
 */

import { NOTIFICATION_KINDS, type NotificationKind } from "@/constants/notifications";
import type { Actor } from "@/lib/auth/actor";
import {
  type Notification,
  notificationPrefs,
  notifications,
} from "@/lib/db/collections/notifications";
import type { Db } from "@/lib/db/types";

type Deps = { db: Db; now?: () => Date };

/** The person a request acts for: a user, or an API key's owner. */
const ownerOf = (actor: Actor): string | null =>
  actor.kind === "user" ? actor.id : actor.kind === "apiKey" ? actor.userId : null;

/**
 * Every notification of one person, newest first. Reads all pages: a person holds at most
 * NOTIFICATIONS_KEPT, so this stays small.
 * @param userId The person.
 * @param db The database.
 */
export const allOf = async (userId: string, db: Db): Promise<Notification[]> => {
  const repo = db.repo(notifications);
  const items: Notification[] = [];
  let after: string | undefined;
  do {
    const page = await repo.findMany({ where: { userId }, limit: 200, after });
    items.push(...page.items);
    after = page.next ?? undefined;
  } while (after);
  return items.sort((a, b) =>
    a.createdAt === b.createdAt ? (a.id < b.id ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1,
  );
};

/**
 * A page of the caller's notifications, newest first. `after` is the previous page's `next`.
 * @param actor The caller.
 * @param deps The database.
 * @param page Page size (default 50) and cursor.
 */
export const listNotifications = async (
  actor: Actor,
  { db }: Deps,
  { limit = 50, after }: { limit?: number; after?: string } = {},
): Promise<{ items: Notification[]; next: string | null }> => {
  const userId = ownerOf(actor);
  if (!userId) return { items: [], next: null };
  const all = await allOf(userId, db);
  const at = after ? all.findIndex((n) => n.id === after) : -1;
  // A cursor that is gone (trimmed, or never ours) ends the list rather than starting it over.
  if (after && at === -1) return { items: [], next: null };
  const start = after ? at + 1 : 0;
  const items = all.slice(start, start + limit);
  const last = items.at(-1);
  return { items, next: last && start + limit < all.length ? last.id : null };
};

/**
 * How many of the caller's notifications are unread.
 * @param actor The caller.
 * @param deps The database.
 */
export const unreadCount = async (actor: Actor, { db }: Deps): Promise<number> => {
  const userId = ownerOf(actor);
  if (!userId) return 0;
  // One indexed read of at most UNREAD_CAP rows: the bell shows "99+" past that.
  const page = await db
    .repo(notifications)
    .findMany({ where: { userId, readAt: null }, limit: UNREAD_CAP });
  return page.items.length;
};

/** The most unread notifications counted; the bell shows 99+ beyond 99. */
export const UNREAD_CAP = 100;

/**
 * Marks the caller's notifications read: the ids given (others' ids are skipped), or all.
 * @param actor The caller.
 * @param which Ids, or "all".
 * @param deps The database and clock.
 */
export const markRead = async (
  actor: Actor,
  which: string[] | "all",
  { db, now = () => new Date() }: Deps,
): Promise<void> => {
  const userId = ownerOf(actor);
  if (!userId) return;
  if (which === "all") {
    // One statement, however many there are.
    await db
      .repo(notifications)
      .updateMany({ userId, readAt: null }, { readAt: now().toISOString() });
    return;
  }
  // Named ids: each checked against the caller, so another person's id changes nothing.
  const at = now().toISOString();
  const repo = db.repo(notifications);
  await Promise.all(
    [...new Set(which)]
      .slice(0, 200)
      .map((id) => repo.updateIf(id, { userId, readAt: null }, { readAt: at })),
  );
};

/** Email settings with each kind's default filled in. */
export type Prefs = Record<NotificationKind, boolean>;

/**
 * The caller's email settings.
 * @param actor The caller.
 * @param deps The database.
 */
export const getPrefs = async (actor: Actor, { db }: Deps): Promise<Prefs> =>
  prefsOf(ownerOf(actor) ?? "", db);

/**
 * A person's email settings, defaults filled in.
 * @param userId The person.
 * @param db The database.
 */
export const prefsOf = async (userId: string, db: Db): Promise<Prefs> => {
  const saved = userId ? await db.repo(notificationPrefs).findById(userId) : null;
  return Object.fromEntries(
    (Object.keys(NOTIFICATION_KINDS) as NotificationKind[]).map((k) => [
      k,
      saved?.email[k] ?? NOTIFICATION_KINDS[k].email,
    ]),
  ) as Prefs;
};

/**
 * Saves the caller's email settings; kinds left out keep what they were.
 * @param actor The caller.
 * @param change Kinds to turn on or off.
 * @param deps The database.
 */
export const setPrefs = async (
  actor: Actor,
  change: Partial<Prefs>,
  { db }: Deps,
): Promise<Prefs> => {
  const userId = ownerOf(actor);
  if (!userId) return prefsOf("", db);
  const known = Object.fromEntries(
    Object.entries(change).filter(([k, v]) => k in NOTIFICATION_KINDS && typeof v === "boolean"),
  );
  const repo = db.repo(notificationPrefs);
  const saved = await repo.findById(userId);
  if (saved) await repo.update(userId, { email: { ...saved.email, ...known } });
  else await repo.insert({ id: userId, email: known });
  return prefsOf(userId, db);
};
