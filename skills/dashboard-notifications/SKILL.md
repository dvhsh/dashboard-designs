---
name: dashboard-notifications
description: Use when a dashboard-designs app needs to tell someone that something happened - an in-app inbox, an unread count or bell, notification emails, or per-person email settings - or when reviewing who can read or clear notifications. Builds on dashboard-email (sendMail) and the data tier's collections. Triggers on "notification", "notify", "inbox", "bell", "unread", "badge count", "email preferences", "notification settings", "activity feed for me".
---

# Dashboard notifications

To tell someone something, call `notify()`. It goes into their inbox, the bell counts it, and, if they left that kind on, it reaches them by email too.

## Use it

```ts
await notify(
  { userId, kind: "invite", text: `notifications.text.inviteAccepted?${new URLSearchParams({ email })}`, href: "/settings" },
  { db, email: (n) => sendMail(notificationMail(to, { text: text(n.text), url }, lang), { mailer, db }) },
);
```

- `text` is a message key, with its values as a query (`useText` reads it). Add the key under `notifications.text`.
- `kind` comes from `NOTIFICATION_KINDS` (`src/constants/notifications.ts`). Each kind has its default email setting. Add a kind there and its label in `notifications.prefs`.
- Leave `email` out when the address is not at hand, as `registerAccount` does for the inviter. Mail failures are reported and never thrown.

## Pieces

| File | Use |
|---|---|
| `src/lib/db/collections/notifications.ts` | `notifications` and `notification_prefs` |
| `src/lib/notifications/notify.ts` | `notify`. It keeps each person's newest `NOTIFICATIONS_KEPT` (200), trimming on about one call in 20 (`trimEvery`), so an inbox can run a little over between trims. |
| `src/lib/notifications/inbox.ts` | `listNotifications`, `unreadCount`, `markRead` and `getPrefs`/`setPrefs`. `unreadCount` reads at most `UNREAD_CAP` (100) rows; mark-all-read is one `updateMany`. These work on the caller's rows only, so another person's id is skipped. |
| `src/app/api/notifications/` | `GET /` (a page plus the unread count), `GET /unread`, and `POST /read` (`{ ids }` or `{ all: true }`) |
| `src/components/shared/notification-bell.tsx` | The bell in `AppShell`'s `status` slot. It polls every `NOTIFICATION_POLL_MS` (60 s) and on window focus. Its name carries the count, shown as 99+ past 99. |
| `/notifications` | The inbox: open one to mark it read, Mark all read, the email settings, and **Send a test notification** |
| `src/emails/notification.tsx` | `notificationMail` |

## Rulings

- The bell polls rather than streams. Server-sent events are per instance, so reaching one person across instances would need pub/sub, or a Durable Object on Workers.
- The email settings live on `/notifications`, next to the inbox they control.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
