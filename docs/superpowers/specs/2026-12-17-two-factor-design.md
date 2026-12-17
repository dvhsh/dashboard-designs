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
