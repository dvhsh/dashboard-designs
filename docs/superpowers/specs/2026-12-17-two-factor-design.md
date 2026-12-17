# Two-factor and magic links: the rest of the SIGN_IN switch

The passkeys phase made sign-in methods switchable. This phase adds the last two David named: TOTP and magic links. "Not every app will have TOTP", so both ship in every app and `SIGN_IN` turns them on. How strict TOTP is depends on the app too, so that is a per-app setting.

## Intent

An app picks, in one constant, whether people can sign in by emailed link and whether TOTP is off, optional, required for admins or required for everyone. Turning either on later is a one-line change.

## Goals

- **Switch:** `SIGN_IN` gains two keys, both off by default (today's behaviour):
  - `magicLink: boolean`: a sign-in method.
  - `totp: false | "optional" | "admins" | "required"`: a second factor, not a way in.
  - `sign-in-methods` still fails when no way in is on (`password`, `passkey`, `magicLink` all false). It also fails when `totp` is on and `password` is off: better-auth's twoFactor enable and disable need a password.
  - `assertMailReady` refuses a production server with `magicLink` on and no Resend.
- **Plugins:** better-auth's `twoFactor` (TOTP and backup codes) and `magicLink`, always loaded, before `nextCookies`. A `before` hook answers 404 on `/two-factor/*` while `totp` is false and on `/sign-in/magic-link` and `/magic-link/*` while `magicLink` is false (the passkeys pattern).
  - `issuer` is `PWA_APP.name`. Ten backup codes, stored encrypted (the plugin default).
  - Magic links: 10 minutes (`MAGIC_LINK_TTL_MS`), token stored hashed, `disableSignUp: true` (a link never makes an account: sign-up stays bootstrap, invite or open, through `registerAccount`).
- **TOTP challenge:** after a password sign-in, an account with TOTP on gets the plugin's two-factor cookie, not a session, and goes to `/verify-2fa`. That page takes a 6-digit code or a backup code, with "Trust this device for 30 days".
  - A magic-link sign-in is one factor, so it gets the same challenge. The plugin only hooks `/sign-in/email`; the builder extends it to `/magic-link/verify`.
  - A passkey sign-in counts as two factors (settled last phase): no challenge.
- **Enforcement (approach A):** with `totp` `"admins"` (admin role) or `"required"` (everyone), a session whose account has no TOTP can reach only `/setup-2fa` and sign out. The dashboard layout redirects there. Server actions and the API refuse it through the actor check, so skipping the page gets nothing. API keys of such an account are refused too.
- **Setup (`/setup-2fa` and Security):** enter the password, scan a QR (or type the secret), confirm one code, then see the ten backup codes once with copy and download. TOTP turns on only after the code is confirmed.
- **Security page:**
  - **TOTP on:** a Two-factor section. Off: "Set up". On: "Regenerate backup codes" and "Turn off". Both need the password.
  - "Turn off" is hidden while the policy requires TOTP for that account. The server refuses it too.
- **Sign-in page:** with `magicLink` on, "Email me a sign-in link" next to the other methods. With `magicLink` on and `password` and `passkey` off, the page is the email field and that button. It answers like `/forgot-password`: the same message for every email, never under `FORGOT_MIN_MS`, at most `MAIL_TO_LIMIT` an hour per address.
- **Mail:** new `magic-link` template (React Email, like the others), in `sampleMails`.
- **Audit:** `2fa.enable`, `2fa.disable`, `2fa.backup-regenerate`, `2fa.backup-used`, `magic-link.send`. Never a secret, code or token.
- **Browser client:** `twoFactorClient()` and `magicLinkClient()` join `src/lib/auth/client.ts` only if a step must run in the browser. Server actions are preferred.
- **Skill:** extend `dashboard-auth-methods`: the switch table gains the new keys, plus TOTP policy, recovery with backup codes, and the Check steps.

## Non-goals

SMS or email one-time codes (the plugin's `otp`). Admin reset of another person's TOTP (an admin deletes and re-invites for now). WebAuthn as a second factor after a password. Magic-link sign-up.

## Anti-goals

- A magic link or a password alone getting past an account's TOTP.
- An account under a required policy using the dashboard, an action or an API key before it sets up TOTP.
- An account turning TOTP off while the policy requires it.
- Magic links or the TOTP endpoints answering while their key is off.
- The sign-in-link form revealing which emails exist.
- A secret, backup code or link token in logs or the audit log.

## Approaches

- **A. Gate in the dashboard (picked by David).** An account that must set up TOTP signs in, then can reach only `/setup-2fa`. One choke point, the existing actor check.
- B. Refuse the session until TOTP is set up, and mail a setup link. Stricter on paper, but a second token flow and page for no real gain: the gated session can do nothing.

## Constraints

- House rules: arrow functions, file headers, JSDoc, tests mirror `src/`, no markup tests, no BS tests.
- **Dependencies:** both plugins are in `better-auth` 1.7.30 (no new package). `uqr` (tiny, no dependencies) draws the QR as SVG: list it in `references/dependencies.md` and sync the app copy.
- `testAuth` turns every method on (`totp: "optional"`), so the suite passes under any `SIGN_IN`.
- **Gates:** four apps green with the default switch, plus a run with `{ password: true, passkey: true, magicLink: true, totp: "required" }`. pg build, d1 OpenNext build, bench a11y and mobile, plugin `bun run check`.

## Settled by Claude

- **`"admins"` as a policy value.** David picked a per-app choice; forcing only admins is the common middle ground. Cost if wrong: one unused value.
- **`uqr` for the QR.** David did not answer; it is small and swapping it out is one file. Cost if wrong: remove it and show the secret only.
- **TOTP needs passwords on.** better-auth has no password-less enable. Passkey-only apps already get two factors from the passkey.
- **Under a required policy, passkey users still set up TOTP** (one rule for every account), but are never challenged for it at a passkey sign-in.
- **Losing the phone and every backup code** goes through an admin re-invite. No self-serve TOTP reset by email: that would make the inbox a one-factor bypass.

## Left to the builder

Exact copy. How the challenge reaches `/magic-link/verify` (a hook, or a wrapper that reuses the plugin's two-factor cookie). Layout of the Two-factor section and the backup-code display.

## Review (2026-12-17)

Built as planned, with these changes:
- **Tests live in the files that mirror `src/`** (`auth.db.test.ts`, `session.db.test.ts`, `forms.db.test.ts`), not separate two-factor files.
- **The plugin's own HTTP `/sign-in/magic-link` always answers 404.** Links are asked for only through `magicLinkForm`, which answers the same for every email and caps mails per address.
- **The magic-link challenge reuses twoFactor's own sign-in hook.** It copies that hook's cookies into a 302 to `/verify-2fa`. If a better-auth upgrade removes the hook, the server refuses to start.
- **`/setup-2fa` serves only accounts the policy holds.** Everyone else sets TOTP up on Security, and only accounts with a password see it there.
- **The dashboard gate wraps page content.** Under `"admins"` or `"required"`, it sits in a Suspense boundary with a route skeleton, so a held account never sees a page flash. The `skeletons` rule also forbids a null fallback.
- **The QR is an `<svg>` drawn from `uqr.encode`**, black on white.
- **`Field` takes an optional `id`**, so the sign-in-link email field does not clash with the password form's.

Fixed after review. Each fix has a test that failed first:
- **A held account could still call better-auth directly.** An admin under `"admins"` without TOTP could reach `/admin/*`, `/change-password`, sessions and keys. Now every better-auth path outside setup, sign-in and sign-out answers 403 (`TOTP_REQUIRED`) for such an account. This also covers the form actions that reach better-auth through `auth.api`.
- **A trusted device lost its trust after one magic-link sign-in.** The rotated trust cookie is now passed on.
- **The `2fa.enable` audit** is recorded when a signed-in account with TOTP off confirms a code. It used to be skipped by any leftover `two_factor` cookie, and it was recorded again on a repeat verify.
- **Code guessing is capped per challenge:** 5 tries per `two_factor` cookie per 10 minutes, whatever the IP (`TOTP_TRY_LIMIT`).
- **A better-auth upgrade that drops twoFactor's sign-in hook** now stops the server at startup, not silently.

Rulings, not fixes:
- **The mail cap in `magicLinkForm` is not split by letter case.** The reviewer asked; the `email` schema lowercases and trims, so `A@x` and `a@x` share one bucket.
- **Under a forcing policy, every dashboard page and every better-auth call waits on one session read.**
- **TOTP flows have not run in a real browser.** The skill's Check section lists the steps by hand.

No deferred minors.
