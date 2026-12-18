/**
 * @file inbox-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of /notifications: the caller's first page and their email settings.
 * @whererun [SERVER]
 */

import { NotificationList } from "@/components/notifications/notification-list";
import { NotificationPrefsForm } from "@/components/notifications/notification-prefs-form";
import { Card } from "@/components/shared/card";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { getPrefs, listNotifications } from "@/lib/notifications/inbox";

/** The request-time part: the caller's first page and settings. */
export const InboxBody = async () => {
  const actor = await requirePageUser("/notifications");
  const db = await getDb();
  const [page, prefs] = await Promise.all([
    listNotifications(actor, { db }),
    getPrefs(actor, { db }),
  ]);
  return (
    <>
      <Card>
        <NotificationList
          items={page.items.map((n) => ({
            id: n.id,
            text: n.text,
            href: n.href,
            createdAt: n.createdAt,
            read: n.readAt !== null,
          }))}
        />
      </Card>
      <Card>
        <NotificationPrefsForm prefs={prefs} />
      </Card>
    </>
  );
};
