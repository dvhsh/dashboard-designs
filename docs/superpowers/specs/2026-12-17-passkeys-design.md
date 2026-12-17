# Passkeys: switchable sign-in methods, passkeys first

David is "big on passkeys". Which methods an app uses depends on the project: Dabers is passkey-only, cps is not. "Not every app will have passkeys. Not every app will have passwords. Not every app will have TOTP." The template has to support each method and let an app turn it on or off. The next phase adds TOTP and magic links behind the same switch.

## Intent

The template ships every sign-in method, and one constant picks which ones an app uses. This phase adds the switch, passkeys, and the passkey-only path (sign-up and recovery without a password). Passwords become one method among others, not the base.

## Goals

- **Switch:** `SIGN_IN` in `src/constants/auth.ts`, `{ password: true, passkey: false }` by default (today's behaviour). It decides which better-auth plugins load, which controls render, which routes answer, and which Security sections show. The next phase adds `totp` and `magicLink` keys.
  - An architecture rule, `sign-in-methods`, fails when every key is false.
  - `assertMailReady` (from the email phase) also refuses a production server with `password: false` and no Resend: passkey-only recovery needs mail.
- **Plugin:** `@better-auth/passkey` in `createAuth`, before `nextCookies`, only when `SIGN_IN.passkey`.
  - `rpID` is the host of `APP_URL`, `origin` is `APP_URL`, and `rpName` is `PWA_APP.name`. The same values on Node and Workers.
  - `registration.requireSession: false` with a `resolveUser` that accepts only an enrol token (below).
- **Browser client:** `src/lib/auth/client.ts`, a better-auth client with `passkeyClient()` only. It is the one browser entry point to better-auth, used only for the WebAuthn ceremonies. Everything else stays on server actions. A new architecture rule, `auth-client-imports`, allows `better-auth/client`, `better-auth/react` and `@better-auth/passkey/client` only in that file.
- **Passkey table:** added to the postgres, d1 and mongo adapters' schema, with migrations where the variant has them.
- **Sign-in page:**
  - **Passkey on:** a "Sign in with a passkey" button, plus conditional UI (`autocomplete="username webauthn"` on the email field) so the browser offers saved passkeys in autofill.
  - **Password off:** no password field and no "Forgot password?" link. Instead: "Lost your passkey?"
- **Register and invite pages:**
  - **Password on:** unchanged.
  - **Password off:** name and email only (plus the invite token). The server creates the account with no password and returns an enrol token. The browser then registers a passkey with it in `context`.
- **Enrol tokens:**
  - One-time, hashed like invite tokens, and good for 15 minutes (`ENROL_TTL_MS`).
  - Stored in a new `passkey_enrolments` table (`tokenHash`, `userId`, `expiresAt`, `usedAt`).
  - `resolveUser` rejects a missing, used or expired token.
  - `afterVerification` marks the token used and records `passkey.add` in the audit log.
- **Recovery (passkey-only):**
  - `/lost-passkey` asks for an email and always answers the same way, like `/forgot-password`, with the same per-address cap and minimum response time.
  - It mails `add-passkey`, a new template that links to `/add-passkey?token=` (an enrol token valid for 1 hour).
  - That page registers a new passkey, then signs the person in.
  - It does not delete the old passkeys. The person removes those on Security.
  - An account left with no passkey (sign-up abandoned mid-ceremony) recovers through the same link.
- **Security page:**
  - **Passkey on:** a Passkeys section that lists each passkey's name, creation date and device type. Each can be renamed or removed. There is an "Add a passkey" button.
  - **Password off:** no Change password section.
- **Last-method guard:** the server refuses to remove a passkey when it is the account's only way in (no password and no other passkey). The message: "Add another passkey before removing this one." The button is also disabled.
- **Admin bootstrap:** the first account follows the same flow as everyone else. With password off, it enrols a passkey before it gets a session.
- **Audit:** `passkey.add`, `passkey.remove`, `passkey.rename`, `passkey.recover` (link sent). Record the passkey id only, never a credential or public key.
- **Skill:** `dashboard-auth-methods` (or extend `dashboard-pages`, see Left to the builder). It covers the switch table, passkey-only setup, `rpID` gotchas (a different subdomain, localhost, preview URLs) and testing.

## Non-goals

TOTP, magic links, backup codes (next phase). Social or OAuth sign-in. Passkey attestation or vendor allow-lists. Cross-origin related origins (`.well-known/webauthn`). Migrating existing password users to passkey-only.

## Anti-goals

- An account that can lock itself out from Security (the last-method guard).
- `/lost-passkey` revealing which emails exist.
- A passkey registered to the wrong user: `resolveUser` trusts only a live enrol token, never an email or id from the browser.
- An app with passkeys off that still answers the passkey endpoints or renders their controls.
- better-auth client code spreading through components (`auth-client-imports`).

## Approaches

- **A. Ship every method and switch it on in `SIGN_IN` (picked by David).** One template, all combinations covered by the four test apps, and turning a method on later is a one-line change. Cost: `@simplewebauthn` is installed even when passkeys are off.
- B. Ask at scaffold time and copy only the chosen files. Leaner apps, but every combination is its own file tree to test, and adding a method later is a manual merge.

## Constraints

- House rules: arrow functions, file headers, JSDoc, tests mirror `src/`, no markup tests.
- **Dependencies:** `@better-auth/passkey` (first-party, pre-approved) and its `@simplewebauthn/server` and `@simplewebauthn/browser`, listed in `references/dependencies.md`.
- **Gates:** four apps green with the default switch, plus a test run with `{ password: false, passkey: true }`. The pg build, the d1 OpenNext build (proves SimpleWebAuthn runs on Workers), bench a11y and mobile.
- WebAuthn ceremonies cannot run in Vitest. Server-side tests call the plugin's endpoints with prepared responses, or stub verification. The browser side is checked by hand (see the skill's Check section).

## Settled by Claude

- **Recovery re-enrols, no reset.** An emailed link adds a new passkey instead of signing the person in directly. Cost if wrong: one extra step on recovery.
- **The enrol token travels as the plugin's `context`.** That is what `resolveUser` exists for, and it keeps the plugin's own routes.
- **The switch is a constant, not env.** It changes the schema and the pages, so it belongs in code review, like `REQUIRE_EMAIL_VERIFICATION`.
- **A passkey sign-in counts as two factors.** Next phase's TOTP will not ask again after one.

## Left to the builder

Exact copy. Whether the skill is new or a section of `dashboard-pages`. Default passkey names (the plugin's AAGUID-based label is fine). Layout of the Passkeys section.

## Review (2026-12-17)

Built as planned, with these changes:
- **The plugin always loads.** A conditional plugin list broke better-auth's inferred types for the admin and API key plugins, so `@better-auth/passkey` is always in the list and a `before` hook answers 404 on `/passkey/*` while `SIGN_IN.passkey` is off. The passkey table exists in every app, empty when unused.
- **Enrol tokens are used once through the existing unique claims table** (`invite_claims`, key `enrol:<id>`): the repo has no conditional update.
- **The skill is new**, `dashboard-auth-methods`, not a section of `dashboard-pages`.
- **With verification on**, a passkey-only sign-up registers its passkey without signing in and goes to `/sign-in?notice=verify`.
- **`testAuth` turns both methods on**, so the suite passes under any `SIGN_IN`. A run with `{ password: false, passkey: true }` passed.

Fixed after review. Each fix has a test that failed first:
- **Last passkey through better-auth's own endpoint:** `/passkey/delete-passkey`, `/passkey/update-passkey` and `/passkey/list-user-passkeys` answer 404; the audited, guarded actions in `passkeys.ts` are the only way.
- **Passkey sign-in skipped verification:** with `REQUIRE_EMAIL_VERIFICATION` on, no session is created for an unconfirmed email, whatever the method (`databaseHooks.session.create.before`).
- **Stale sessions could add a passkey:** a signed-in add needs a session younger than better-auth's `freshAge` (1 day).
- **Passwords off still mailed resets:** `/request-password-reset`, `/reset-password`, `/change-password` and `/set-password` answer 404 while `SIGN_IN.password` is off.
- **Two removes at once** could leave a password-less account with no passkey: removes take a per-account claim.
- **A bad enrol token** answers 403, not 500.
- **`lostPasskeyAction` with passkeys off** answers the same and sends nothing.

Rulings, not fixes:
- If the server dies mid-remove, the per-account claim stays and that account's removes answer "Another change is in progress" until the `invite_claims` row is deleted. Rare, and it errs toward keeping passkeys.
- An enrol token is used up before the passkey row is written. If that write fails, the person asks for a new link.
- The WebAuthn ceremonies have not run in a real browser. The skill's Check section lists the steps by hand.

No deferred minors.
