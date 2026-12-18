# Notifications: design

Date: 2026-12-17 · Branch: `feat/dashboard-notifications` · Tier: data, plus a slot in the stack's `AppShell` · Goal: `docs/superpowers/goal.md` phase 4

## Intent

Things happen in a dashboard while you are away: a colleague accepts your invite, a job finishes. People need one place that says what happened since they last looked, a count on every page, and a say over which of these also reach their inbox by email.

## Goals

- A **bell** in the app shell. It shows the unread count, which is announced in its accessible name ("Notifications, 3 unread"). It links to `/notifications`.
- **`/notifications`.** The newest notifications come first, with unread ones marked. Opening one marks it read, and **Mark all read** clears them all. There is also **Send a test notification**, which notifies yourself and shows the email path.
- **Email preferences** on `/settings`, one checkbox per kind, saved per person. A notification is emailed only when its kind is on.
- **One real event:** when someone registers with an invite, the admin who created the invite is notified in-app.
- `notify()` is the one call any feature uses.

## Non-goals

- Push to the browser over SSE. The streaming code is per instance, and pushing one person's events across instances would need a pub/sub. The bell polls every 60 s and on window focus, through TanStack Query. A ruling records this.
- Web Push or mobile push. Digest emails.

## Anti-goals

- **Reading or clearing someone else's notifications.** Every query is scoped to the caller.
- **An inbox that grows forever.** Each person keeps their newest 200.
- **Email for kinds a person turned off,** or email sent from inside the request that is slow because of it. Mail goes out through `sendMail`, which never throws and times out after 10 s.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Notifications in a `notifications` collection, polled count, page inbox | Works on every target and every database the data tier supports. It is simple, and testable with the memory db. The count lags by up to 60 s. |
| B | SSE push per user | Instant, but per-instance on Node, and Workers would need a Durable Object to hold the connections. |
| C | A third-party service (Novu, Knock) | Paid and external. Against the goal's spend-nothing rule. |

## Design

- **Constants:**
  - `NOTIFICATION_KINDS = { invite: { email: true }, system: { email: true } }`. The values are default email prefs.
  - `NOTIFICATIONS_KEPT = 200`
  - `NOTIFICATION_POLL_MS = 60_000`
- **Collections:**
  - `notifications`: `{ id, userId, kind, text, href: string | null, createdAt, readAt: string | null }`. Its index is `["userId", "readAt"]`. `text` is a message key that carries its values as a query, as `useText` reads them.
  - `notification_prefs`: `{ id: userId, email: Record<kind, boolean> }`.
- **`notify({ userId, kind, text, href }, { db, now?, email? })`:**
  - It inserts the notification, then trims the person's notifications to the newest 200.
  - When the person's pref for the kind is on and `email` is given, it calls `email(notification)`.
  - It returns the notification.
- **Inbox, `src/lib/notifications/inbox.ts`.** Every function takes the actor and works only on that actor's rows:
  - `listNotifications(actor, { db, after })`, newest first, in pages of 50
  - `unreadCount(actor, { db })`
  - `markRead(actor, ids | "all", { db, now })`
  - `getPrefs(actor, { db })` and `setPrefs(actor, prefs, { db })`
- **Routes** (`defineRoute`, `auth: "user"`):
  - `GET /api/notifications?after=` returns `{ items, next, unread }`
  - `GET /api/notifications/unread` returns `{ unread }`
  - `POST /api/notifications/read` with `{ ids?: string[]; all?: true }`
- **Mail:**
  - The template is `src/emails/notification.tsx`, built by `notificationMail(to, { text, href }, lang)`. It is added to the `/dev/emails` samples.
  - The test notification on `/notifications` sends it to the caller's own address, when the pref is on.
- **Invite:** `registerAccount`, after a successful invite sign-up, calls `notify({ userId: invite.createdBy, kind: "invite", text: "notifications.text.inviteAccepted?email=<email>", href: "/settings" })`. It is in-app only, because the inviter's address isn't at hand there. A ruling records this.
- **UI:**
  - `AppShell` gains an optional `status` slot, rendered in the phone header and at the top of the sidebar.
  - The data-tier layout passes `<NotificationBell />`, a client component. It polls `/api/notifications/unread` with `useQuery` (`refetchInterval`, `refetchOnWindowFocus`) and links to `/notifications`.
  - The `/notifications` page (data tier) is listed in `PARENT_LINKED` from the bell's file.
  - `NotificationPrefsForm` on `/settings`.
- **Messages:** the `notifications` namespace.

## Tests

- `notify.db.test.ts`:
  - It inserts the notification.
  - It keeps only the newest 200.
  - It calls email only when the pref is on: the default is on, and a person can turn it off.
- `inbox.db.test.ts`:
  - It lists only the caller's notifications, newest first.
  - `markRead` with another person's id does nothing.
  - `"all"` clears only the caller's.
  - The unread count follows.
  - Prefs round-trip and defaults fill in.
- `invites.db.test.ts`: registering with an invite notifies its creator.
- `notification-bell.test.tsx`: the count is in the accessible name, and it is hidden at 0.
- The mail samples include the notification template, which the existing preview test covers.
- No markup tests.

## Left to the builder

- The page layout.
- Whether Mark read happens on view or on click. On click is the default.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- A failing notification broke the sign-up it followed, leaving a made account and a used invite behind an error. The invite notification's failure is now reported and never thrown (`invites.db.test.ts`).
- **Send a test notification** could mail any address without limit. It now allows 3 an hour per person and mails only a confirmed address (`test-notification.db.test.ts`).
- `href` was taken as given, so a future caller could link the inbox to another site. `notify()` now refuses anything but a path inside the app (`//x`, `https://x`, `javascript:`) (`notify.db.test.ts`).
- An email sender that threw at once, or a failing read of the settings, failed `notify` after the row was stored. Both are now inside the guard (`notify.db.test.ts`).
- Minor, fixed: a list cursor that no longer exists ends the list instead of starting over (`inbox.db.test.ts`).

Rulings on the rest:

- Every inbox call reads the person's rows, at most 200 of them. That is bounded and cheap enough. A real app with more traffic would count with the index.
- The test notification links to the current page. The reload shows it.
- The email subject is the notification text, written in the sender's language. Only the test sends mail today, and it goes to the sender.
- Removing notifications and settings on account deletion belongs to the account-lifecycle phase, which adds deletion.
- The bell test checks the accessible name, which is behaviour: the unread count is announced through it.
- `AppShell` mounts both bells, and CSS shows one. React Query shares the poll.
- An unknown text key shows as the key. React escapes it.
- The `actor as NonNullable` casts are kept. `auth: "user"` guarantees the actor.

No deferred minors.

