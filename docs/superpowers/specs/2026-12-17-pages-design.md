# Default pages: sign-in, register, invite, 404, 500, settings, security

David asked for "a default pages skill": sign-in, register, invite, 404, 500, settings and security. Approach and invite model agreed in chat ("yeah that sounds about right").

## Intent

Every app built from the template needs the same set of pages before anyone can use it, and today the template has none of the auth pages (`requirePageUser` redirects to a `/sign-in` that does not exist) and only placeholder 404 and root-error pages. This phase ships them once, on the template's design tokens, and a skill that says how to extend them.

## Goals

- **Sign-in** `/sign-in`: email and password, honours `?next=` through `safeNext`, a generic error on bad credentials (never says which half was wrong).
- **Register** `/register`: closed by default. Open only (a) while the app has no users, where the first account becomes `admin` (bootstrap), or (b) with a valid invite token, or (c) when the app sets `OPEN_SIGNUP` in `src/constants/auth.ts`.
- **Invites**: an admin creates one in settings (email optional, role, 7-day expiry) and copies a one-time link `/invite/<token>`. The token is random (32 bytes, base64url); only its SHA-256 hash is stored. Redeeming creates the user with the invite's role, marks the invite used, signs the user in, and records an audit entry. Admins can list and revoke pending invites. Permission `invite:create|read|revoke`, admin only.
- **404** `not-found.tsx` and **500** `error.tsx` (new, per-segment, retry plus reference code, reports once) and `global-error.tsx`, all styled with theme tokens.
- **Settings** `/settings`: name (email read-only), theme (light, dark, system).
- **Security** `/settings/security`: change password (revokes other sessions), list and revoke sessions, list, create and revoke API keys through the existing `createServiceKey`/`revokeServiceKey`.
- **Check** `default-pages`: fails when any of the default page files is missing.
- `NAV` gains Settings; Security is `PARENT_LINKED` from settings.
- `better-auth` sign-up endpoint is disabled (`disableSignUp: true`); every account is made server-side through `createUser`.

## Non-goals

Password reset, email verification, emailed invites (no mailer), 2FA, passkeys, OAuth, orgs.

## Anti-goals

- A token stored in the clear, reusable, or valid past expiry.
- Two first users both becoming admin (bootstrap must be race-free).
- A sign-in that leaks whether an email exists.
- An open redirect through `next`.

## Approaches

- **Admin-made invite links, sign-up closed (picked by David).** No mailer needed.
- Emailed invites. Rejected for now: needs a mailer first.
- Open sign-up plus admin approval. Rejected: more states, still needs a notice channel.

## Constraints

House rules: arrow functions, headers, JSDoc, tests mirror `src/`, `src/lib` modules tested, no markup tests, no new dependency. Auth pages live in `templates/data/common` (they need the auth module); 404 and 500 in `templates/stack`. Four apps green, pg build, d1 OpenNext build, bench a11y and mobile.

## Settled by Claude

- **Bootstrap is race-free:** the first registration inserts a fixed-id `bootstrap` doc in an `invites` collection in the same transaction-free step before creating the user; a second concurrent insert fails on the duplicate id. Cost if wrong: two admins on a fresh deploy.
- Invites are a collection (`invites`) on the existing `Db`, so all four data variants get them free.
- Sign-in and register are server actions with `useActionState`, so they work before JS loads.
- Signed-in visitors to `/sign-in` or `/register` go to `/overview`.

## Left to the builder

Layout of the auth card, exact copy, session list fields.
