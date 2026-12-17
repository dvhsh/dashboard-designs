---
name: dashboard-auth-methods
description: Use when choosing or changing how people sign in to a dashboard-designs app - passwords, passkeys, or passkeys only - when turning SIGN_IN methods on or off, adding passkey sign-in or autofill, managing passkeys on Security, recovering a lost passkey, or when passkey registration fails on a domain, a preview URL or localhost, the RP ID does not match, sign-in-methods or auth-client-imports fails, or production refuses to start with passwords off. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages and dashboard-email. Triggers on "passkey", "passkeys", "webauthn", "passwordless", "passkey only", "sign-in methods", "SIGN_IN", "lost passkey", "add passkey", "rpID", "conditional UI", "autofill sign in", "simplewebauthn".
---

# Dashboard auth methods

Every app ships every sign-in method, and `SIGN_IN` in `src/constants/auth.ts` picks which ones it uses. Today: passwords and passkeys. TOTP and magic links join the same switch later. Never delete a method's files to turn it off: flip the switch, so turning it back on stays a one-line change.

| `SIGN_IN` | Sign-in page | Register and invite | Recovery | Security |
|---|---|---|---|---|
| `{ password: true, passkey: false }` (default) | Email and password | Name, email, password | `/forgot-password` | Password, devices, API keys |
| `{ password: true, passkey: true }` | Both, and passkeys in the email field's autofill | Name, email, password; add passkeys on Security | `/forgot-password` | Adds Passkeys |
| `{ password: false, passkey: true }` | Passkey button and autofill only | Name and email, then **Create your passkey** | `/lost-passkey` emails a link to add a new passkey | Passkeys, devices, API keys |

`sign-in-methods` fails when every method is `false`. A production server with `password: false` and no Resend refuses to start (`assertMailReady`): a passkey-only account's only way back is an email.

| File | Use |
|---|---|
| `src/constants/auth.ts` | `SIGN_IN`, `ENROL_TTL_MS` (15 min), `RECOVER_TTL_MS` (1 h), `LAST_METHOD`, `RECOVER_SENT` |
| `src/lib/auth/auth.ts` | The `@better-auth/passkey` plugin: always loaded (its table and types stay), its endpoints answer 404 while `SIGN_IN.passkey` is off. better-auth's own passkey list, rename and delete always 404 (passkeys.ts does them, audited and guarded). Password endpoints 404 while `SIGN_IN.password` is off. A signed-in passkey add needs a fresh session (1 day). With verification on, no session for an unconfirmed email, passkey or not |
| `src/lib/auth/passkeys.ts` | Enrol tokens (`issueEnrolment`, `resolveEnrolment`, `consumeEnrolment`) and your own passkeys (`listPasskeys`, `renamePasskey`, `removePasskey`, `canRemove`, `hasPassword`) |
| `src/lib/auth/client.ts` | The only browser auth client: `signInWithPasskey`, `addPasskey`, `autofillReady`. `auth-client-imports` fails any other file importing `better-auth/client`, `better-auth/react` or `@better-auth/*/client` |
| `src/lib/db/collections/passkey-enrolments.ts` | Enrol tokens, stored as hashes |
| `src/components/auth/passkey-sign-in.tsx`, `passkey-enrol.tsx` | The ceremonies' buttons |
| `/lost-passkey`, `/add-passkey?token=` | Recovery. Both 404 while passkeys are off |

## 1. How passkey-only sign-up works

1. The register form sends name and email (and the invite token). `registerAccount` makes the account with no password and returns `enrol`, a one-time token good for 15 minutes.
2. The form swaps to **Create your passkey**. It is a button, not an automatic prompt, because Safari creates a passkey only after a tap.
3. The browser registers the passkey with the token as the plugin's `context`. `resolveUser` accepts only a live token; `afterVerification` uses it up (a unique claim, so two tabs cannot both use it) and records `passkey.add`. Without a session, nothing from the browser (an email, a user id) can name the account.
4. The account is signed in and goes to `/overview`. With `REQUIRE_EMAIL_VERIFICATION` on, it registers without signing in and goes to `/sign-in?notice=verify`.

The first account (the admin) follows the same path. An account that left before step 3 has no way in yet: `/lost-passkey` sends it a link.

## 2. Recovery

`/lost-passkey` answers "If that email has an account, we sent a link to add a passkey." for every email, never in under `FORGOT_MIN_MS`, and mails one address at most 3 times an hour (`MAIL_TO_LIMIT`), like `/forgot-password`. The `add-passkey` email links to `/add-passkey?token=`, good once, for 1 hour. It adds a passkey and signs in. It never removes the old passkeys: the person does that on Security, so a stolen inbox cannot quietly lock out the owner.

## 3. Security page

Each passkey shows its kind (synced, or this device only), its date and a name field. **Remove** is disabled, and the server refuses it with "Add another passkey before removing this one.", when it is the last passkey of an account with no password. **Add a passkey** registers one for the signed-in account.

## 4. The RP ID

Passkeys belong to a domain (the relying party ID). The plugin takes `rpID` from the host of `APP_URL` and checks the browser's origin against `APP_URL`.

- A passkey made on `app.example.com` does not work on `example.com` or on another subdomain. Pick the final host before people enrol.
- A preview URL (another host) cannot use production passkeys. Test with its own accounts.
- `localhost` works in Chrome and Safari over plain HTTP. `127.0.0.1` and LAN IPs do not: browsers need a domain or `localhost`.
- On Workers, `APP_URL` must be the public host, not the `workers.dev` one, unless people sign in there.
- Changing the domain later orphans every passkey. Passkey-only users then recover through `/lost-passkey` on the new domain.

## 5. Switching an existing app

- **Passwords on, adding passkeys:** set `passkey: true`. The table already exists; people add passkeys on Security.
- **Going passkey-only:** first turn passkeys on and let everyone add one, then set `password: false`. Accounts without a passkey recover through `/lost-passkey`. Passwords stay stored but unused.
- Never turn both off. The rule stops it.

## Check

```bash
bun run test tests/lib/auth tests/architecture
```

The WebAuthn ceremonies need a real browser; Vitest covers the server side. By hand, with mail working:

1. Passkey-only: register the first account, create the passkey, sign out, and sign back in with the button and with autofill.
2. On Security, add a second passkey, rename it, remove it. Try to remove the last one: refused.
3. `/lost-passkey` for your email and for an unknown one: the same message, one email. Use the link once, then again: the second time fails.
4. With passkeys off, `/lost-passkey` and `/api/auth/passkey/generate-register-options` answer 404.
5. Repeat step 1 in Safari and on a phone, and once on Workers after `wrangler deploy` to a preview.
