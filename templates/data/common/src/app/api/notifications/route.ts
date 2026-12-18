/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The caller's notifications, newest first, a page at a time, with the unread count.
 * @whererun [SERVER]
 */

import { getDb } from "@/lib/db";
import { defineRoute } from "@/lib/http/define-route";
import { listNotifications, unreadCount } from "@/lib/notifications/inbox";

/** `?after=` is the previous page's `next`. */
export const GET = defineRoute(
  { auth: "user", name: "notifications.list" },
  async ({ request, actor }) => {
    const db = await getDb();
    const who = actor as NonNullable<typeof actor>;
    const after = new URL(request.url).searchParams.get("after") ?? undefined;
    return {
      ...(await listNotifications(who, { db }, { after })),
      unread: await unreadCount(who, { db }),
    };
  },
);
