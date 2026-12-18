---
name: dashboard-auth-methods
description: Use when choosing or changing how people sign in to a dashboard-designs app - passwords, passkeys, passkeys only, emailed sign-in links, or TOTP two-factor with backup codes - when adding a captcha (Turnstile or another service, invisible or interactive) to sign-in, register or the mail forms, when turning SIGN_IN methods on or off, requiring two-factor for admins or everyone, adding passkey sign-in or autofill, managing passkeys or two-factor on Security, recovering a lost passkey or authenticator, or when passkey registration fails on a domain, a preview URL or localhost, the RP ID does not match, a TOTP code is refused, sign-in-methods or auth-client-imports fails, or production refuses to start with passwords off or magic links on. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages, dashboard-email, dashboard-principles, dashboard-a11y, dashboard-mdx and dashboard-i18n. Triggers on "passkey", "passkeys", "webauthn", "passwordless", "passkey only", "sign-in methods", "SIGN_IN", "lost passkey", "add passkey", "rpID", "conditional UI", "autofill sign in", "simplewebauthn", "2fa", "two-factor", "totp", "authenticator app", "backup codes", "magic link", "sign-in link", "passwordless email".
---

# Dashboard auth methods

Every app ships every sign-in method, and `SIGN_IN` in `src/constants/auth.ts` picks which ones it uses: `password`, `passkey` and `magicLink` (ways in) and `totp` (a second factor, not a way in). Never delete a method's files to turn it off: flip the switch, so turning it back on stays a one-line change.

| `SIGN_IN` | Sign-in page | Register and invite | Recovery | Security |
|---|---|---|---|---|
| `{ password: true, passkey: false }` (default) | Email and password | Name, email, password | `/forgot-password` | Password, devices, API keys |
| `{ password: true, passkey: true }` | Both, and passkeys in the email field's autofill | Name, email, password; add passkeys on Security | `/forgot-password` | Adds Passkeys |
| `{ password: false, passkey: true }` | Passkey button and autofill only | Name and email, then **Create your passkey** | `/lost-passkey` emails a link to add a new passkey | Passkeys, devices, API keys |

| `magicLink` | Effect |
|---|---|
| `false` (default) | Nothing; `/sign-in/magic-link` and `/magic-link/*` answer 404 |
| `true` | "Email me a sign-in link" on sign-in. Alone (password and passkey off), the page is that email field. A link signs in once, for 10 minutes, and never makes an account |

| `totp` | Who uses TOTP |
|---|---|
| `false` (default) | Nobody; `/two-factor/*`, `/verify-2fa` and `/setup-2fa` answer 404 |
| `"optional"` | Anyone with a password may turn it on in Security |
| `"admins"` | Admins must set it up before using the dashboard; others may |
| `"required"` | Everyone must set it up first |

`sign-in-methods` fails when `password`, `passkey` and `magicLink` are all `false`, and when `totp` is on with `password` off (better-auth turns TOTP on and off with the password; a passkey already counts as two factors). A production server without Resend refuses to start (`assertMailReady`) with `password: false` (a passkey-only account's only way back is an email) or with `magicLink: true`.

| File | Use |
|---|---|
| `src/constants/auth.ts` | `SIGN_IN`, `TotpPolicy`, `totpRequired(policy, role)`, `ENROL_TTL_MS` (15 min), `RECOVER_TTL_MS` (1 h), `MAGIC_LINK_TTL_MS` (10 min), `TRUST_DEVICE_DAYS` (30), `BACKUP_CODES` (10), `LAST_METHOD`, `RECOVER_SENT`, `MAGIC_LINK_SENT`, `TOTP_REQUIRED` |
| `src/lib/auth/auth.ts` | The `@better-auth/passkey` plugin: always loaded (its table and types stay), its endpoints answer 404 while `SIGN_IN.passkey` is off. better-auth's own passkey list, rename and delete always 404 (passkeys.ts does them, audited and guarded). Password endpoints 404 while `SIGN_IN.password` is off. A signed-in passkey add needs a fresh session (1 day). With verification on, no session for an unconfirmed email, passkey or not |
| `src/lib/auth/auth.ts` (two-factor, magic links) | better-auth's `twoFactor` and `magicLink` plugins, always loaded, 404 while their key is off. The plugin's own HTTP `/sign-in/magic-link` always 404s: `magicLinkForm` asks for links (one answer for every email, `MAIL_TO_LIMIT`, `FORGOT_MIN_MS`). A magic link for an account with TOTP on ends at `/verify-2fa` like a password does. `/two-factor/disable` answers 403 while the policy requires TOTP for that account. Audit: `2fa.enable`, `2fa.disable`, `2fa.backup-regenerate`, `2fa.backup-used`, `magic-link.send` |
| `src/lib/auth/session.ts` | `actorFrom` marks `needsTotp` on an account the policy holds. `requireUser`, `action()` and `defineRoute` refuse it (403, `TOTP_REQUIRED`), its API keys are refused, and `requirePageUser` sends it to `/setup-2fa`. `requireSetupUser` lets it through, for `/setup-2fa` only |
| `src/lib/auth/forms.ts` (two-factor) | `enableTotpForm`, `confirmTotpForm`, `verifyTotpForm` (6 digits or a backup code, "Trust this device"), `disableTotpForm`, `regenerateBackupCodesForm`, `magicLinkForm`. `signInForm` returns `twoFactor: true` instead of a session |
| `src/components/auth/totp-gate.tsx`, `totp-check.tsx` | Under `"admins"` or `"required"`, every dashboard page waits for the session check; a held account goes to `/setup-2fa` |
| `/verify-2fa?next=`, `/setup-2fa` | The sign-in challenge, and setup for a held account. Others set TOTP up on Security |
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

## 4. Two-factor

- **Setup:** password, then scan the QR (`uqr`) or type the key, then one code. TOTP is on only after that code. Ten backup codes show once, with Copy and Download.
- **Sign-in:** a password or a magic link for an account with TOTP on gets only the `two_factor` cookie (10 minutes) and `/verify-2fa`. A passkey sign-in skips it: the passkey is two factors. "Trust this device" skips it for 30 days on that browser.
- **Lost phone:** a backup code signs in once; then **New backup codes** on Security. Lost phone and every code: an admin removes the account and sends a new invite. There is no email reset of TOTP: that would make the inbox a one-factor way in.
- **Codes refused:** the phone's clock is off. TOTP allows one 30-second step either side.
- **Switching on `"required"` in a running app:** everyone without TOTP lands on `/setup-2fa` at their next page view; their API keys stop until they finish.

## 5. The RP ID

Passkeys belong to a domain (the relying party ID). The plugin takes `rpID` from the host of `APP_URL` and checks the browser's origin against `APP_URL`.

- A passkey made on `app.example.com` does not work on `example.com` or on another subdomain. Pick the final host before people enrol.
- A preview URL (another host) cannot use production passkeys. Test with its own accounts.
- `localhost` works in Chrome and Safari over plain HTTP. `127.0.0.1` and LAN IPs do not: browsers need a domain or `localhost`.
- On Workers, `APP_URL` must be the public host, not the `workers.dev` one, unless people sign in there.
- Changing the domain later orphans every passkey. Passkey-only users then recover through `/lost-passkey` on the new domain.

## 6. Switching an existing app

- **Passwords on, adding passkeys:** set `passkey: true`. The table already exists; people add passkeys on Security.
- **Going passkey-only:** first turn passkeys on and let everyone add one, then set `password: false`. Accounts without a passkey recover through `/lost-passkey`. Passwords stay stored but unused.
- **Adding magic links:** set `magicLink: true` and make sure Resend works in production.
- **Requiring two-factor:** start with `"optional"`, ask people to set it up, then `"admins"` or `"required"`.
- Never turn every way in off. The rule stops it.

## 7. Captcha

Off until both keys are set. On, sign-in, register (invites too), forgot-password, magic-link and lost-passkey need a valid token. The server checks it in `forms.ts` before any auth call or mail. A failed check says "Confirm you're human, then try again." and the widget asks for a new token, because each token works once. Signed-in forms (2FA codes, password change) have none: a session and rate limits guard them.

- **Turn on:** create a Turnstile widget for the app's host in the Cloudflare dashboard, then set `CAPTCHA_SITE_KEY` and `CAPTCHA_SECRET_KEY`. Set them for `next build` as well as the server: the auth pages are prerendered with the site key, and the CSP is built with the provider's origin. The build stamps its site key; a server whose `CAPTCHA_SITE_KEY` differs (or a build that had none) throws "rebuild with the captcha keys set" on the first form instead of refusing everyone quietly.
- **Modes:** `CAPTCHA_MODE=invisible` shows the widget only when Cloudflare wants the person to act; `interactive` (default) always shows it. The widget type chosen on the site key in the dashboard (managed, non-interactive, invisible) also decides how often Turnstile asks.
- **Over HTTP:** with captcha on, better-auth's own `/api/auth/sign-in/email`, `/request-password-reset` and `/forget-password` answer 404, so a bot cannot skip the forms. Passkey sign-in has no captcha: a passkey is already proof of a person with a device.
- **Language:** English pages draw the widget in English; other locales let Turnstile follow the browser.
- **Blocked script:** if the widget cannot load (an ad blocker, a CSP built without the keys), the form says so.
- **Failure is closed:** if siteverify cannot be reached, answers an error or takes more than 5 seconds, the form is refused.
- **Bound to this app and this form:** each form sends its own action (`sign-in`, `register`, `forgot-password`, `magic-link`, `lost-passkey`). The server accepts a token only when its action matches and its hostname is `APP_URL`'s host, so a token solved on another form, or on another site sharing the site key, fails. A site key used on several hosts works as long as each app has its own `APP_URL`. An app served on a second host (www and apex, a preview domain) fails every check there: redirect it to `APP_URL`'s host. Such a mismatch is logged at `warn` with the token's hostname and action.
- **Logs:** a bad secret (`invalid-input-secret`, `missing-input-secret`), Cloudflare's `internal-error` and an unreachable or slow siteverify (`network`) go to `reportError` at `error` with the codes. `bad-request` (our request was malformed) is reported too. A bad, expired or reused token is the visitor's failure and is not logged, so bots cannot flood the logs. The token and the secret are never logged.
- **Another service:** write `src/lib/captcha/<name>.ts` as a `CaptchaProvider` (script, ready, render, verify), add it to `CAPTCHA_PROVIDERS` in `providers.ts`, add its CSP sources to `CAPTCHA_CSP` in `src/constants/captcha.ts`, and set `CAPTCHA_PROVIDER=<name>`.
- **Testing:** unit tests pass `verifyCaptcha` in `FormDeps`. For a real run, Cloudflare's test keys always pass: site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`. Site `2x00000000000000000000AB` always fails. The test secrets answer with hostname `example.com` and no action, so the hostname and action checks skip them.

## Check

```bash
bun run test tests/lib/auth tests/architecture
```

The WebAuthn ceremonies need a real browser; Vitest covers the server side. By hand, with mail working:

1. Passkey-only: register the first account, create the passkey, sign out, and sign back in with the button and with autofill.
2. On Security, add a second passkey, rename it, remove it. Try to remove the last one: refused.
3. `/lost-passkey` for your email and for an unknown one: the same message, one email. Use the link once, then again: the second time fails.
4. With passkeys off, `/lost-passkey` and `/api/auth/passkey/generate-register-options` answer 404.
5. With the Turnstile test keys set, sign in: the widget shows, sign-in works. With site key `2x00000000000000000000AB`, the form answers "Confirm you're human" every time.
6. Repeat step 1 in Safari and on a phone, and once on Workers after `wrangler deploy` to a preview.
6. TOTP `"optional"`: on Security, set up two-factor with a real authenticator app, save the codes, sign out. Sign in with the password: `/verify-2fa` asks for a code. Sign in again with a backup code; use the same code once more: refused.
7. Magic links on: ask for a link for your email and an unknown one: the same message, one email. Use the link: with TOTP on, it ends at `/verify-2fa`.
8. TOTP `"required"`: an account without it lands on `/setup-2fa` from any dashboard page; Security has no **Turn off**.
