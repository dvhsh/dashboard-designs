/**
 * @file notify.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The one call features use to tell someone something: stores it in their inbox, keeps their newest NOTIFICATIONS_KEPT, and emails it when they left that kind on.
 * @whererun [SERVER]
 */

import { NOTIFICATIONS_KEPT, type NotificationKind } from "@/constants/notifications";
import { type Notification, notifications } from "@/lib/db/collections/notifications";
import type { Db } from "@/lib/db/types";
import { allOf, prefsOf } from "@/lib/notifications/inbox";
import { reportError } from "@/lib/observability/report-error";

/** What to tell whom. `text` is a message key, values as a query; `href` is where it leads. */
export type NotifyInput = {
  userId: string;
  kind: NotificationKind;
  text: string;
  href: string | null;
};

/** What notify talks to. `email` sends one notification by mail; left out, nothing is mailed. */
export type NotifyDeps = {
  db: Db;
  now?: () => Date;
  email?: (n: Notification) => Promise<unknown>;
  /** How many to keep; NOTIFICATIONS_KEPT unless a test needs fewer. */
  keep?: number;
};

/**
 * Notifies one person.
 * @param input The notification.
 * @param deps The database, clock and mail sender.
 */
export const notify = async (
  input: NotifyInput,
  { db, now = () => new Date(), email, keep = NOTIFICATIONS_KEPT }: NotifyDeps,
): Promise<Notification> => {
  const repo = db.repo(notifications);
  const created = await repo.insert({ ...input, createdAt: now().toISOString(), readAt: null });
  const mine = await allOf(input.userId, db);
  await Promise.all(mine.slice(keep).map((n) => repo.remove(n.id)));
  if (email && (await prefsOf(input.userId, db))[input.kind]) {
    // Mail is a copy: the inbox already has it, so a failure is reported, never thrown.
    await email(created).catch((error: unknown) =>
      reportError("warn", error, { area: "notifications", step: "email" }),
    );
  }
  return created;
};
