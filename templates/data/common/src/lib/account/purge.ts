/**
 * @file purge.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Removes what the app keeps for a person when their account is deleted: uploads and their bytes, notifications, email settings, their terms acceptance and the invites they left open. Audit entries stay: that is what an audit log is for.
 * @whererun [SERVER]
 */

import { invites } from "@/lib/db/collections/invites";
import { legalAcceptances } from "@/lib/db/collections/legal";
import { notificationPrefs, notifications } from "@/lib/db/collections/notifications";
import { passkeyEnrolments } from "@/lib/db/collections/passkey-enrolments";
import { uploads } from "@/lib/db/collections/uploads";
import type { Collection, Db, Doc, Where } from "@/lib/db/types";
import { reportError } from "@/lib/observability/report-error";
import type { Storage } from "@/lib/storage-types";

/** What purgeAccountData talks to. */
export type PurgeDeps = { db: Db; storage: Storage };

/**
 * Every row matching `where`, page by page.
 * @param db The database.
 * @param c The collection.
 * @param where The filter.
 */
export const every = async <T extends Doc>(
  db: Db,
  c: Collection<T>,
  where: Where<T>,
): Promise<T[]> => {
  const found: T[] = [];
  let after: string | undefined;
  do {
    const page = await db.repo(c).findMany({ where, limit: 200, after });
    found.push(...page.items);
    after = page.next ?? undefined;
  } while (after);
  return found;
};

/**
 * Removes one person's data.
 * @param userId The person.
 * @param deps The database and storage.
 */
export const purgeAccountData = async (
  userId: string,
  { db, storage }: PurgeDeps,
): Promise<void> => {
  for (const u of await every(db, uploads, { userId })) {
    await storage
      .remove(u.key)
      .catch((error: unknown) =>
        reportError("warn", error, { area: "account", step: "purge-file", userId, key: u.key }),
      );
    await db.repo(uploads).remove(u.id);
  }
  for (const n of await every(db, notifications, { userId }))
    await db.repo(notifications).remove(n.id);
  await db.repo(notificationPrefs).remove(userId);
  await db.repo(legalAcceptances).remove(userId);
  for (const e of await every(db, passkeyEnrolments, { userId }))
    await db.repo(passkeyEnrolments).remove(e.id);
  for (const i of await every(db, invites, { createdBy: userId }))
    if (!i.usedAt) await db.repo(invites).remove(i.id);
};
