---
name: dashboard-pages
description: Use when adding, changing or reviewing the pages every dashboard-designs app ships - sign-in, register, invite links, the 404 page, the error pages, settings, security (password, devices, API keys) - or when sign-up should open or close, the first admin cannot get in, an invite link fails, a user is sent to a /sign-in that 404s, or default-pages fails. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-email, dashboard-auth-methods, dashboard-principles, dashboard-a11y, dashboard-mdx and dashboard-i18n. Triggers on "sign in", "login page", "register", "sign up", "invite", "invite link", "first user", "admin account", "404", "not found page", "500", "error page", "settings page", "security page", "change password", "sessions", "devices", "API keys page".
---

# Dashboard default pages

Every app ships the same pages before anyone can use it. The template has them all; `tests/architecture/rules/pages.ts` fails when one is missing (`default-pages`). Change their copy and layout freely. Keep what they check. Never add an allowlist entry for `default-pages`.

| Route or file | What it does | Code |
|---|---|---|
| `/sign-in` | Email and password; returns to `?next=` (same-site only) | `src/app/[locale]/(auth)/sign-in/`, `sign-in-form.tsx` |
| `/register` | First account (becomes admin), or open sign-up; otherwise "ask for an invite" | `src/app/[locale]/(auth)/register/`, `register-form.tsx` |
| `/invite?token=` | Makes an account from an invite link | `src/app/[locale]/(auth)/invite/` |
| `/forgot-password` | Email in, reset link out; the same answer for every email | `src/app/[locale]/(auth)/forgot-password/` |
| `/reset-password?token=` | New password from a mailed link; signs out every session | `src/app/[locale]/(auth)/reset-password/` |
| `/settings` | Name, theme, link to Security; admins also get Invites | `src/app/[locale]/(dashboard)/settings/` |
| `/settings/security` | Change password, sign out other devices, API keys | `settings/security/` |
| `not-found.tsx` | 404, inside no layout | `src/app/not-found.tsx` |
| `error.tsx` | A page threw: Try again, a reference, reported once | `src/app/error.tsx` |
| `global-error.tsx` | The root layout threw: its own `<html>`, Reload | `src/app/global-error.tsx` |

The logic sits in `src/lib/auth/`, tested without a browser:

| File | Use |
|---|---|
| `src/constants/auth.ts` | `OPEN_SIGNUP` (false), `REQUIRE_EMAIL_VERIFICATION` (false), `INVITE_TTL_MS` (7 days), `PASSWORD_MIN` (8) |
| `src/lib/auth/invites.ts` | `createInvite`, `listInvites`, `revokeInvite`, `checkInvite`, `signupMode`, `registerAccount` |
| `src/lib/auth/forms.ts` | `signInForm`, `registerForm`, `forgotPasswordForm`, `resetPasswordForm`, `changePasswordForm`, `renameForm`, `listSessions`, `revokeSession`, `listKeys` |
| `src/lib/auth/request-deps.ts` | `formDeps()` (real auth, db, headers, limiter), `signedIn()` |
| `src/lib/db/collections/invites.ts` | `invites` (token hash, role, expiry, used, revoked) and `invite_claims` (one row per thing used once) |

## 1. Who may make an account

better-auth's own sign-up endpoint is off (`disableSignUp: true`). Every account is made by `registerAccount`, which picks one path:

1. **Invite token.** The invite must be live (not used, revoked or expired) and, when it names an email, for that email. The account gets the invite's role.
2. **No users yet.** The first account becomes `admin`. This is how a fresh deploy gets its admin: open `/register`.
3. **`OPEN_SIGNUP` true.** The account gets `user`.
4. Otherwise: "Sign-up is by invite only."

Each one-time step (an invite, the bootstrap) is claimed by inserting a row with a unique `key` into `invite_claims` before the account is made. Two people racing get one success and one CONFLICT, which reads as "not valid". When making the account fails (the email exists), the claim is removed and the invite still works.

The `bootstrap` claim is permanent. If every account is later deleted, nobody becomes admin through `/register` until you delete the `bootstrap` row from `invite_claims` by hand.

To open sign-up, set `OPEN_SIGNUP = true`. Never re-enable better-auth's endpoint: it skips the role, the invite and the audit log.

## 2. Invites

An admin opens Settings, picks a role and, optionally, the one email that may use it, and copies the link. It is shown once.

- The token is 32 random bytes; only its SHA-256 hash is stored, so a leaked table cannot be redeemed.
- It works once, for 7 days (`INVITE_TTL_MS`), until revoked.
- Create, redeem and revoke are audited (`invite.create`, `invite.redeem`, `invite.revoke`), never with the token.
- Permissions: `invite:create`, `invite:read`, `invite:revoke`, admin only.
- **Email the link** sends the invite email when the invite names an address (`dashboard-email`). The link is still shown once; never store it.
- The token rides in the query string (`/invite?token=`), not a `[token]` segment: a static page prerenders its shell under Cache Components, while a `[param]` page would need every root-layout `usePathname` reader inside Suspense. The page sets `referrer: "no-referrer"`, so the token never leaks to a linked site.

## 3. Sign-in

- One message for an unknown email and a wrong password ("Wrong email or password."), so the form never says which accounts exist.
- 10 tries a minute per IP for sign-in, register and forgot-password together (`AUTH_FORM_LIMIT`). The IP comes from `clientIp`: `CF-Connecting-IP` on Workers; elsewhere only the one header the proxy overwrites, `TRUSTED_IP_HEADER` (default `x-real-ip`, which Traefik on Coolify sets; for `x-forwarded-for` the last hop counts). Every other header is client-supplied and ignored. With none, every caller shares one `unknown` bucket, so make sure the proxy sends it.
- `next` goes through `safeNext`: an outside URL falls back to `/`.
- A signed-in visitor to `/sign-in` or `/register` goes to `/overview`.
- When the account is made but signing in fails, register sends the user to `/sign-in` instead of an error page (a resubmit would say the email exists).
- Register says when an email already has an account. That is only reachable with an invite, on first run or with `OPEN_SIGNUP`; with open sign-up it tells anyone which emails exist, as every open sign-up form does.
- The forms are server actions with `useActionState`: they work before JavaScript loads. Errors sit under their field (`aria-describedby`, `aria-invalid`); a form-level error is an alert.
- Which sign-in methods the pages offer (passwords, passkeys, passkey-only) comes from `SIGN_IN`: see `dashboard-auth-methods`.
- Forgot and reset password, the password-changed notice and email verification (off by default) send mail: see `dashboard-email`. With `MAIL_DISABLED`, an admin resets a password with better-auth's admin `setUserPassword`.

## 4. Settings and security

- Settings and Security call `requirePageUser`, so a stale cookie lands on sign-in, not on a broken page.
- Changing the password needs the current one, signs out every other session and mails a notice. A session that ended while the page was open gets "Your session ended. Sign in again." rather than an error page.
- The device list never sends session tokens to the browser: Sign out sends the session id, and the server finds the token.
- A new API key can hold only permissions its owner holds (`heldPermissions`, then `createServiceKey`). The secret is shown once in `<code>` with Copy; the list shows the first characters only.
- Settings is in `NAV`. Security, sign-in, register, forgot and reset password, the invite page and `/dev/emails` are in `PARENT_LINKED` (`dashboard-governance`).

## 5. Error pages

- `not-found.tsx` says what happened and links to `/overview`.
- `error.tsx` keeps the layout, so the nav still works. It reports once (`sendClientError`), shows the digest as a reference and offers Try again (`reset`).
- `global-error.tsx` replaces the root layout: it imports `globals.css` itself and reloads with a full page load, because the client router may be what broke.
- Copy says what happened and what to do; never a raw error message (`dashboard-feedback`).

## 6. Adding a settings section

Put the logic in `src/lib/` with a test. Add a server action in `settings/actions.ts`: wrap it in `action()` with a permission, and export an `async` function (a `"use server"` file exports only async functions). Then add a client component in `src/components/settings/` that calls the action through `useRunAction` (it toasts the error, or refreshes the page). Form parts (`Field`, `FormError`, `SubmitButton`) live in `src/components/shared/`; native controls come from `src/components/ui/` (`Input`, `Select`, `Checkbox`, `Label`).

## Check

```bash
bun run test tests/architecture tests/lib/auth
bun run bench:a11y && bun run bench:mobile
```

The bench runs with no database, so it skips `/settings` (`BENCH_SKIP` in `bench/lib/routes.ts`); it still covers the signed-out pages when they are in `NAV`. Check Settings and Security by hand at 393 px and with the keyboard.

Then, on a fresh database:
1. Open `/register`. It says the first account becomes the admin. Create it.
2. In Settings, make an invite. Open the link in a private window and register.
3. Open the link again: it says the link has expired, was used, or was revoked.
4. Back on `/register`, the page says accounts are by invite only.
5. Sign in on two browsers, change the password on one, and check that the other is signed out.

## Account lifecycle

`/settings` lets a person manage their own account end to end.

- **Change email** (`EmailForm`, `changeEmailForm` in `src/lib/account/email.ts`). better-auth's `changeEmail` runs with `sendChangeEmailConfirmation`: a confirmed address gets the `change-email` mail and must approve the move, so a stolen session cannot take the account. The new address is then verified. Every new address verifies before the move, confirmed account or not. Failures answer like success, so nothing says whether an address is taken.
- **Download my data** (`GET /api/account/export`, 5 an hour). `collectAccountData` returns a JSON file holding the profile, sign-ins, passkeys, API keys (prefix only), uploads, notifications with their settings, and audit entries. It holds no tokens, hashes or secrets.
- **Delete account** (`DeleteAccount`, a `DangerDialog` with the typed word `delete`, plus the password for password accounts). better-auth's `deleteUser` removes the auth rows. Its `beforeDelete` hook does two things:
  - It refuses the last admin (`account.errors.lastAdmin`).
  It refuses the last admin (`account.errors.lastAdmin`); roles may be comma lists. Once the row is gone, `afterDelete` removes keys, passkeys and two-factor rows by owner (Mongo has no cascades), then runs `purgeAccountData`. A purge failure is reported with the user id, and the deletion stands. Passwordless accounts with an old session are told to sign in again.

When you add a collection that belongs to a person, add it to `purgeAccountData` and `collectAccountData`.

