/**
 * @file notifications.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description In-app notifications, and each person's email settings for them.
 * @whererun [SERVER]
 */

import type { NotificationKind } from "@/constants/notifications";
import { defineCollection } from "@/lib/db/types";

/** One notification. `text` is a message key carrying its values as a query. */
export type Notification = {
  id: string;
  userId: string;
  kind: NotificationKind;
  text: string;
  href: string | null;
  createdAt: string;
  readAt: string | null;
};

/** A person's email settings by kind; the id is the user id. Kinds not listed use their default. */
export type NotificationPrefs = { id: string; email: Partial<Record<NotificationKind, boolean>> };

/** Notifications by owner and read state. */
export const notifications = defineCollection<Notification>("notifications", [
  { fields: ["userId", "readAt"] },
]);

/** Email settings, one per person. */
export const notificationPrefs = defineCollection<NotificationPrefs>("notification_prefs");
