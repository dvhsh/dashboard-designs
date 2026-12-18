/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The caller's unread count, for the bell.
 * @whererun [SERVER]
 */

import { getDb } from "@/lib/db";
import { defineRoute } from "@/lib/http/define-route";
import { unreadCount } from "@/lib/notifications/inbox";

/** `{ unread }`. */
export const GET = defineRoute(
  { auth: "user", name: "notifications.unread" },
  async ({ actor }) => ({
    unread: await unreadCount(actor as NonNullable<typeof actor>, { db: await getDb() }),
  }),
);
