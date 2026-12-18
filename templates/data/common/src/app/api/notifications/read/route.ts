/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Marks the caller's notifications read: some ids, or all.
 * @whererun [SERVER]
 */

import { z } from "zod";
import { getDb } from "@/lib/db";
import { defineRoute } from "@/lib/http/define-route";
import { markRead, unreadCount } from "@/lib/notifications/inbox";

const body = z.union([
  z.object({ ids: z.array(z.string()).max(200) }),
  z.object({ all: z.literal(true) }),
]);

/** Answers the new unread count. */
export const POST = defineRoute(
  { auth: "user", name: "notifications.read", body },
  async ({ actor, body: input }) => {
    const db = await getDb();
    const who = actor as NonNullable<typeof actor>;
    await markRead(who, "all" in input ? "all" : input.ids, { db });
    return { unread: await unreadCount(who, { db }) };
  },
);
