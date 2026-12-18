/**
 * @file test-notification.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The "send a test notification" path: at most TEST_PER_HOUR an hour per person, and mailed only to a confirmed address, so it cannot be used to mail-bomb anyone.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Notification } from "@/lib/db/collections/notifications";
import type { Db } from "@/lib/db/types";
import { allOf } from "@/lib/notifications/inbox";
import { notify } from "@/lib/notifications/notify";

/** Test notifications one person may send an hour. */
export const TEST_PER_HOUR = 3;

const TEXT = "notifications.text.test";
const HOUR = 3_600_000;

/** What sendTestNotification talks to. `verified`: the caller's address is confirmed. */
export type TestDeps = {
  db: Db;
  email: (n: Notification) => Promise<unknown>;
  verified: boolean;
  now?: () => Date;
};

/**
 * Notifies the caller with a test message.
 * @param actor The caller.
 * @param deps The database, mail sender, address state and clock.
 * @returns False when the hourly limit is reached.
 */
export const sendTestNotification = async (
  actor: Actor,
  { db, email, verified, now = () => new Date() }: TestDeps,
): Promise<boolean> => {
  if (actor.kind !== "user") return false;
  const since = new Date(now().getTime() - HOUR).toISOString();
  const recent = (await allOf(actor.id, db)).filter((n) => n.text === TEXT && n.createdAt >= since);
  if (recent.length >= TEST_PER_HOUR) return false;
  await notify(
    { userId: actor.id, kind: "system", text: TEXT, href: "/notifications" },
    { db, now, email: verified ? email : undefined },
  );
  return true;
};
