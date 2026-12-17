# Two-factor and Magic Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `SIGN_IN` gains `magicLink` and a per-app `totp` policy, built on better-auth's `twoFactor` and `magicLink` plugins.

**Architecture:** Both plugins always load; the `hooks.before` in `auth.ts` 404s their paths while their key is off (the passkeys pattern). A sign-in by password or magic link for an account with TOTP on ends at `/verify-2fa`. A required policy is enforced in `actorFrom` (`session.ts`), the one place every page, action and API key resolves an actor, so an account that must set up TOTP gets only `/setup-2fa`.

**Tech Stack:** Next 16.5, better-auth 1.7.30 (`better-auth/plugins` `twoFactor`, `magicLink`), `uqr`, React Email, Vitest, Biome.

**Spec:** `docs/superpowers/specs/2026-12-17-two-factor-design.md`

## Global Constraints

- Arrow functions only. File headers. JSDoc on every export. Tests mirror `src/` (`*.db.test.ts` when they hit the database). No markup tests, no BS tests.
- Default `SIGN_IN` adds `magicLink: false, totp: false`: today's behaviour must not change.
- `type TotpPolicy = false | "optional" | "admins" | "required"`.
- Plugins before `nextCookies()`. `issuer` = `PWA_APP.name`. 10 backup codes. Trust device 30 days. `MAGIC_LINK_TTL_MS` 10 min, `storeToken: "hashed"`, `disableSignUp: true`.
- Magic-link form answers `MAGIC_LINK_SENT = "If that email has an account, we sent a sign-in link."` for every email, ≥ `FORGOT_MIN_MS`, capped by `MAIL_TO_LIMIT`.
- Required-but-missing copy: `TOTP_REQUIRED = "Set up two-factor authentication to continue."`
- Audit actions `2fa.enable`, `2fa.disable`, `2fa.backup-regenerate`, `2fa.backup-used`, `magic-link.send`; never secrets, codes or tokens.
- `testAuth` defaults to every method on with `totp: "optional"`.
- UI: `PendingButton`, `Press`, `Label` (ui-primitives rule); async form actions; only `src/lib/auth/client.ts` imports better-auth client code.
- Gates: e2e-pg, e2e-mongo, e2e-pgcf, e2e-d1 green; e2e-pg with `{ password: true, passkey: true, magicLink: true, totp: "required" }` green (revert after); pg build; d1 OpenNext build; bench a11y + mobile; plugin `bun run check`.

## Review Focus

1. Magic link alone for an account with TOTP on must not yield a session: verify ends with the two-factor cookie, no session cookie. Test in Task 3.
2. Required policy + no TOTP + API key: request refused, not served. Test in Task 4.
3. `/two-factor/disable` called directly while the policy requires TOTP for that account: refused. Test in Task 4.
4. A backup code used twice: the second fails. Test in Task 2.
5. Keys off: `/two-factor/*`, `/sign-in/magic-link`, `/magic-link/verify` answer 404; `/verify-2fa`, `/setup-2fa` pages `notFound()` while `totp` false. Test in Task 2 and Task 3.

---

### Task 1: Switch, rules, mail guard, dependency

**Files:**
- Modify: `templates/data/common/src/constants/auth.ts`, `templates/data/common/src/lib/mail/index.ts`, `templates/stack/tests/architecture/rules/sign-in.ts`, `references/dependencies.md` (+ app `docs/dependencies.md` copy), `skills/dashboard-stack/SKILL.md` install line
- Test: `tests/rules/sign-in.test.ts`, `templates/data/common/tests/lib/mail/index.test.ts`

**Interfaces:**
- Produces: `TotpPolicy`; `SignInMethods = { password; passkey; magicLink: boolean; totp: TotpPolicy }`; `MAGIC_LINK_TTL_MS = 10 * 60_000`; `MAGIC_LINK_SENT`; `TOTP_REQUIRED`; `TRUST_DEVICE_DAYS = 30`; `BACKUP_CODES = 10`.
- Produces: `totpRequired(policy: TotpPolicy, role: string): boolean` in `constants/auth.ts` (`"required"` → true, `"admins"` → `role === "admin"`, else false).
- `checkSignInMethods` fails when `password`, `passkey`, `magicLink` all false, and when `totp` is truthy with `password` false. `assertMailReady` takes `magicLink?` and throws in production without Resend when it is true.

- [ ] Failing rule tests: `{ password:false, passkey:false, magicLink:true, totp:false }` passes; all ways in false fails; `{ password:false, passkey:true, magicLink:false, totp:"optional" }` fails. Failing mail test: production + `magicLink: true` + log mailer throws. Failing unit test for `totpRequired` (four policies × admin/user).
- [ ] Implement; run `bun run test tests/rules` (plugin) and app `tests/lib/mail tests/constants`. PASS.
- [ ] Add `uqr` to the scratch apps and both dependency docs. Commit.

### Task 2: twoFactor plugin wiring

**Files:**
- Modify: `templates/data/common/src/lib/auth/auth.ts`, test helper `testAuth`, the three adapters' schema/migrations (twoFactor table, `user.twoFactorEnabled`)
- Test: `templates/data/common/tests/lib/auth/auth.two-factor.db.test.ts`

**Interfaces:**
- `twoFactor({ issuer: PWA_APP.name, backupCodeOptions: { amount: BACKUP_CODES }, trustDeviceMaxAge: TRUST_DEVICE_DAYS * 86_400 })`. `before` hook: `/two-factor/*` → 404 while `signIn.totp` is false.
- Audit via the plugin's endpoints' after hook (or `hooks.after` on path): `/two-factor/verify-totp` with enable → `2fa.enable`, `/two-factor/disable` → `2fa.disable`, `/two-factor/generate-backup-codes` → `2fa.backup-regenerate`, `/two-factor/verify-backup-code` → `2fa.backup-used`.

- [ ] Failing tests: default switch → `POST /api/auth/two-factor/enable` 404 (Focus 5); on: enable with password → `totpURI` starting `otpauth://totp/`, user not yet enabled; verify a code from the secret (`createOTP` from `@better-auth/utils/otp` or the plugin's helper) → enabled + `2fa.enable` audit; password sign-in then answers `twoFactorRedirect: true` and sets no session cookie; backup code works once, the second time fails (Focus 4).
- [ ] Implement. PASS. Run adapter tests in pg, mongo, d1 (new table migrates). Commit.

### Task 3: Magic links

**Files:**
- Create: `templates/data/common/src/emails/magic-link.tsx`
- Modify: `auth.ts`, `lib/mail/{send.ts,messages.ts}`, `lib/auth/forms.ts`
- Test: `tests/lib/auth/auth.magic-link.db.test.ts`, `tests/lib/auth/forms.db.test.ts`, `tests/lib/mail/messages.test.ts`

**Interfaces:**
- `magicLink({ expiresIn: MAGIC_LINK_TTL_MS / 1000, storeToken: "hashed", disableSignUp: true, sendMagicLink })`; `sendMagicLink` mails `magicLinkMail(to, url)` via `defer`. `before` hook: `/sign-in/magic-link`, `/magic-link/*` → 404 while `signIn.magicLink` is false.
- TOTP challenge on `/magic-link/verify`: an `after` hook that, when the new session's user has `twoFactorEnabled` and no trusted-device cookie, revokes the session and issues the plugin's two-factor cookie, the same shape `/sign-in/email` produces, and redirects to `/verify-2fa`. Reuse the plugin's own helper if it exports one; otherwise mirror `verify-two-factor.mjs`.
- `magicLinkForm(form, deps): Promise<{ ok: true; message: typeof MAGIC_LINK_SENT }>`: same cap and pad as `forgotPasswordForm`; known email → calls `auth.api.signInMagicLink`, audits `magic-link.send`.

- [ ] Failing tests: key off → `/sign-in/magic-link` 404 (Focus 5); known email → one mail with `/api/auth/magic-link/verify?token=`; unknown → no mail, same message, ≥ `FORGOT_MIN_MS`; 4th in an hour sends nothing; verify link for a non-TOTP account → session; for a TOTP account → no session cookie, two-factor cookie set, redirect `/verify-2fa` (Focus 1); link used twice → second fails; unknown email never creates a user.
- [ ] Implement. PASS. Commit.

### Task 4: Policy enforcement

**Files:**
- Modify: `lib/auth/session.ts`, `lib/auth/auth.ts`
- Test: `tests/lib/auth/session.db.test.ts`, `tests/lib/auth/auth.two-factor.db.test.ts`

**Interfaces:**
- `AuthConfig.signIn.totp` drives it. `actorFrom` returns `{ kind: "user", ..., needsTotp: true }` when `totpRequired(policy, role) && !user.twoFactorEnabled`. `requireUser`/`requirePageUser` throw `AppError("FORBIDDEN", TOTP_REQUIRED)` / redirect `/setup-2fa` for it; an API-key actor of such an account is refused.
- `before` hook: `/two-factor/disable` → 403 when `totpRequired` for the session's user.

- [ ] Failing tests: `"admins"` + admin without TOTP → `requireUser` FORBIDDEN with `TOTP_REQUIRED`; same for plain user → allowed; `"required"` + API key of user without TOTP → refused (Focus 2); `/two-factor/disable` under `"required"` → 403 (Focus 3); after enabling → allowed.
- [ ] Implement. PASS. Commit.

### Task 5: Pages and Security

**Files:**
- Create: `app/(auth)/verify-2fa/page.tsx`, `app/(auth)/setup-2fa/page.tsx`, `components/auth/{verify-2fa-form,magic-link-form}.tsx`, `components/settings/two-factor-panel.tsx` (setup steps shared by `/setup-2fa`), `components/settings/backup-codes.tsx`
- Modify: `components/auth/sign-in-body.tsx`, `sign-in-form.tsx`, `app/(auth)/actions.ts`, `settings/actions.ts`, `security-body.tsx`, `lib/auth/forms.ts`, `constants/nav.ts` (`PARENT_LINKED`), `public-paths.ts`, `pages.ts`, `references/folder-map.md`, `lib/auth/client.ts` only if a browser step proves necessary
- Test: `tests/lib/auth/forms.db.test.ts`

**Interfaces:**
- Form functions in `forms.ts`: `verifyTotpForm` (code or backup code, `trust` checkbox), `enableTotpForm(password) → { totpURI, backupCodes }`, `confirmTotpForm(code)`, `disableTotpForm(password)`, `regenerateBackupCodesForm(password) → { backupCodes }`. All use `AUTH_FORM_LIMIT`.
- `signInForm` returns `{ ok: true, twoFactor: true }` when better-auth answers `twoFactorRedirect`; the form then routes to `/verify-2fa`.
- QR: `renderSVG(totpURI)` from `uqr`, plus the secret shown as text. Backup codes shown once via `secret-once.tsx` pattern, with copy and download.
- `/verify-2fa`, `/setup-2fa` `notFound()` while `totp` false; `/setup-2fa` reachable by a `needsTotp` actor; dashboard layout redirects such actors there.

- [ ] Failing form tests: `verifyTotpForm` wrong code → VALIDATION, right code → session; `signInForm` on a TOTP account → `twoFactor: true`; `disableTotpForm` wrong password → refused.
- [ ] Build UI. Gate e2e-pg (typecheck, lint, tests). Commit.

### Task 6: Docs and skill

- Extend `skills/dashboard-auth-methods/SKILL.md`: switch table with `magicLink` and `totp`, policy table, the challenge, backup-code recovery (admin re-invite after both are lost), RP-style gotchas (clock skew, trusted device), Check steps by hand. Update description triggers ("2fa", "totp", "two-factor", "magic link", "backup codes", "authenticator").
- README, CHANGELOG, `plugin.json` description. Commit.

### Task 7: Gates

- [ ] Four apps green with defaults. e2e-pg with `{ password: true, passkey: true, magicLink: true, totp: "required" }` green (revert after).
- [ ] pg build, d1 OpenNext build, bench a11y + mobile, plugin `bun run check`. Ledger results.
