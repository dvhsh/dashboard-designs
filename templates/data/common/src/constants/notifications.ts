/**
 * @file notifications.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Notification kinds with their default email setting, how many each person keeps, and how often the bell checks.
 * @whererun [SHARED]
 */

/** Each kind, and whether it is emailed unless the person turns that off. */
export const NOTIFICATION_KINDS = {
  invite: { email: true },
  system: { email: true },
} as const satisfies Record<string, { email: boolean }>;

/** One kind of notification. */
export type NotificationKind = keyof typeof NOTIFICATION_KINDS;

/** Each person keeps their newest this many. */
export const NOTIFICATIONS_KEPT = 200;

/** How often the bell checks the unread count. */
export const NOTIFICATION_POLL_MS = 60_000;
