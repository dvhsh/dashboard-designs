# Account lifecycle: design

Date: 2026-12-17 · Branch: `feat/dashboard-account` · Tier: data · Goal: `docs/superpowers/goal.md` phase 5

## Intent

A person owns their account. They can rename it and change its picture, which both exist already. They can also:

- move it to a new email address without anyone being able to hijack that move,
- take their data with them,
- delete it, with everything the app keeps about them going too.

## Goals

- **Change email.**
  - From `/settings`, a person enters the new address. better-auth's `changeEmail` mails a confirmation link to the **old** address (`sendChangeEmailConfirmation`).
  - Once that link is followed, a verification link goes to the **new** address. The email changes only when both are clicked.
  - A person whose address was never verified changes it directly (`updateEmailWithoutVerification`), because nothing was proven about the old one.
- **Download my data.** `GET /api/account/export` answers a JSON file (`Content-Disposition: attachment`) holding everything that belongs to the caller:
  - profile
  - sessions (device and time, never tokens)
  - passkeys (names and dates)
  - API keys (names, prefixes and permissions, never hashes)
  - uploads (metadata)
  - notifications and email settings
  - audit entries they made

  There are no secrets in it.
- **Delete account.**
  - A `DangerDialog` asks the person to type `delete`, plus their password when the account has one.
  - better-auth's `deleteUser` (with `beforeDelete`) removes the user, sessions, accounts, passkeys and keys.
  - Our `purgeAccountData` removes uploads (rows and bytes), notifications and settings, and pending invites they made. Audit entries are kept, which is the point of an audit log, and still point at the old id.
  - The last admin cannot delete their account. They are told to make someone else admin first.

## Non-goals

- A grace period before deletion or an undo. Deletion is immediate, and the typed confirmation is the brake.
- Exporting files' bytes. The export lists them, and each can still be downloaded until deletion.

## Anti-goals

- **Takeover through email change.** A stolen session alone must not move the account to an attacker's address. The old address has to confirm.
- **A data export that leaks a secret,** such as a session token, a key hash or a TOTP secret.
- **Leftovers after deletion,** such as private files still served, or notifications still stored.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | better-auth's `changeEmail` and `deleteUser`, with our hooks for mail and data cleanup | The auth tables stay consistent and the mail flows are tested upstream. We own only our collections. |
| B | Our own email-change tokens and delete | Duplicates what better-auth already does safely. |

## Design

- **`createAuth`:**
  - `user.changeEmail = { enabled: true, updateEmailWithoutVerification: true, sendChangeEmailConfirmation }`. The confirmation is mailed to the old address with a new template, `change-email`.
  - `user.deleteUser = { enabled: true, beforeDelete }`. `beforeDelete` refuses the last admin (`APIError` FORBIDDEN, `account.errors.lastAdmin`) and calls `purgeAccountData`. It is injectable through `AuthConfig.purge`.
- **`src/lib/account/`:**
  - `collectAccountData(actor, { auth, db, headers })` returns `AccountExport`.
  - `purgeAccountData(userId, { db, storage })`.
- **Forms in `forms.ts`:**
  - `changeEmailForm(form, deps)`. It validates the address and refuses the current one. It calls `auth.api.changeEmail({ body: { newEmail, callbackURL: "/settings" } })` and answers `{ ok, values }` with the key `settings.email.sent`.
  - `deleteAccountForm(form, deps)`. The confirm word must be `delete`. It calls `auth.api.deleteUser({ body: { password? } })` and redirects to `/sign-in` with `deleted=1`.
- **Route:** `GET /api/account/export` uses `defineRoute({ auth: "user", limit: 5/hour })`.
- **UI on `/settings`:**
  - `EmailForm`, under Profile.
  - Under a new "Your account" card: a **Download my data** link and a **Delete account** danger button (`DangerDialog`, typed confirmation, with a password field when the account has a password).
- **Messages:** `settings.email.*` and `settings.account.*`, `account.errors.lastAdmin`, and the `email.changeEmail.*` template copy.

## Tests

- `tests/lib/account/export.db.test.ts`:
  - Only the caller's rows appear.
  - No `token`, `hash`, `secret` or `key` value appears anywhere in the JSON.
- `tests/lib/account/purge.db.test.ts`:
  - The caller's uploads (rows and storage), notifications, settings and pending invites go.
  - Other people's stay.
- `forms.db.test.ts`:
  - Change email to the current address is refused, and an invalid address is refused.
  - A valid one calls changeEmail, and an unverified user's email changes at once.
  - Delete without the word is refused, and the last admin is refused.
  - A user who deletes is gone, and their notifications too.
- The mail samples include `change-email`.
- No markup tests.
