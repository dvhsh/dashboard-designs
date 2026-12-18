# Captcha Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the shipped captcha stop waiting on siteverify after 5 s, report the failures that point at the operator, and accept a token only for its own form's action and the app's hostname.

**Architecture:** `verify` returns a `CaptchaOutcome` instead of a boolean. `captchaVerifier` in `config.ts` checks the hostname and action and does the logging, once, for every provider. Each form and its `<Captcha />` name one `CaptchaAction`.

**Tech Stack:** Next 16 server actions, Vitest. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-17-captcha-hardening-design.md`

## Global Constraints

- Paths are under `templates/data/common/` unless they start with `templates/stack/`.
- Actions: `sign-in`, `register`, `forgot-password`, `magic-link`, `lost-passkey`.
- Timeout: `CAPTCHA_VERIFY_TIMEOUT_MS = 5000`, applied with `AbortSignal.timeout`.
- A thrown fetch, an abort or a non-200 status gives `{ success: false, codes: ["network"] }`.
- Report at `error`, with `{ area: "auth/captcha", codes }`, only when the codes include `network`, `missing-input-secret`, `invalid-input-secret` or `internal-error`. Never log the token or the secret.
- Expected hostname: `new URL(APP_URL).hostname`.
- The host and action checks are skipped for Cloudflare test secrets: `1x0000000000000000000000000000000AA`, `2x0000000000000000000000000000000AA` and `3x0000000000000000000000000000000AA`.
- House rules:
  - Arrow functions only.
  - File headers and JSDoc.
  - Tests mirror `src/`.
  - No markup tests.
  - Every string goes in messages.
  - Builds use the inline dummy env; never open `.env*`.
- Tests run in a scratch data-tier app (same harness as the captcha phase). The full gate runs once, at the end.

## Review Focus

1. A Turnstile answer with no `action` field: with a real secret it fails, because we always send an action. Task 2 test.
2. `hostname` differs only in case or by a trailing dot: compare lowercase with the dot stripped. Task 2 test.
3. A timeout surfaces as `AbortError` or `TimeoutError` depending on the runtime: both map to `network`. Task 1 test.
4. A reporter that throws must not turn a failed check into a 500. `reportError` never throws, but the injected one is wrapped too. Task 2 test.
5. An `APP_URL` with a port (`localhost:3000`): `hostname` drops the port, which matches what Turnstile reports. Task 2 test.

---

### Task 1: Provider outcome, actions, timeout

**Files:**
- Modify: `src/lib/captcha/provider.ts`, `src/lib/captcha/turnstile.ts`, `src/constants/captcha.ts`
- Test: `tests/lib/captcha/turnstile.test.ts`

**Interfaces:**
- Produces:
  - `type CaptchaOutcome = { success: boolean; hostname?: string; action?: string; codes: string[] }`
  - `CAPTCHA_ACTIONS` (the `as const` tuple) and `type CaptchaAction`
  - `CAPTCHA_VERIFY_TIMEOUT_MS`
  - `TURNSTILE_TEST_SECRETS: readonly string[]`
  - `CaptchaRenderOptions.action: CaptchaAction`
  - `verify(...) => Promise<CaptchaOutcome>`

- [ ] **Step 1: Write the failing tests** in `turnstile.test.ts`:
  - "verify passes an abort signal": the fake fetcher records `init.signal instanceof AbortSignal`.
  - "a rejected fetch (AbortError and TimeoutError) gives network": expect `{ success: false, codes: ["network"] }`.
  - "non-200 gives network".
  - "error-codes, hostname and action come through": the answer is `{ success: false, "error-codes": ["invalid-input-secret"], hostname: "a.test", action: "sign-in" }`.
  - "render passes action": the stub `turnstile.render` receives `action: "register"`.
  - Change the existing tests that assert `true`/`false` to assert `.success`.
- [ ] **Step 2: Run** `bun run test tests/lib/captcha/turnstile.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the interface changes and Turnstile's `verify` and `render`. Add the constants to `constants/captcha.ts`.
- [ ] **Step 4: Run** again. Expected: PASS. Then run `bun run typecheck`. Expected: errors only in `config.ts` and its callers. Task 2 fixes them.
- [ ] **Step 5: Commit** `feat(captcha): verify returns the outcome, sends an action, times out at 5s`

### Task 2: Server check and logging

**Files:**
- Modify: `src/lib/captcha/config.ts`
- Test: `tests/lib/captcha/config.test.ts`

**Interfaces:**
- Consumes: Task 1's types and constants.
- Produces: `captchaVerifier(source, fetcher, built, report = reportError) => ((form: FormData, headers: Headers, action: CaptchaAction) => Promise<boolean>) | undefined`. `Source` gains `APP_URL: string`.

- [ ] **Step 1: Write the failing tests.** Use a fake fetcher that answers a set outcome, with a real (non-test) secret unless a test says otherwise.
  - Passes with the right hostname and action. Also passes for `APP_URL=http://localhost:3000` when the hostname is `localhost`.
  - Passes for `A.TEST.` against `https://a.test`.
  - Fails for the wrong hostname, the wrong action or a missing action.
  - With test secret `1x…AA`, passes for hostname `example.com` and an empty action.
  - The reporter is called once for `invalid-input-secret` and once for `network`.
  - The reporter is not called for `invalid-input-response`, for `timeout-or-duplicate` or for a host mismatch.
  - The reporter's arguments, stringified, contain neither the token nor the secret.
  - A reporter that throws still gives false, and the call does not throw.
- [ ] **Step 2: Run** `bun run test tests/lib/captcha/config.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Add a host normaliser: lowercase it and strip one trailing dot. Call `report` inside a try block.
- [ ] **Step 4: Run** again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(captcha): bind tokens to hostname and action, report operator failures`

### Task 3: Forms and widget pass their action

**Files:**
- Modify:
  - `src/lib/auth/forms.ts`: `FormDeps.verifyCaptcha` and `captchaPassed`, plus the five calls at about lines 141, 174, 219, 243 and 286.
  - `src/lib/auth/request-deps.ts`
  - `src/components/auth/captcha.tsx`
  - The five `*-form.tsx` components.
- Test: `tests/lib/auth/forms.db.test.ts` (the captcha describe), `tests/lib/auth/request-deps.test.ts`, `tests/components/auth/captcha.test.tsx`

**Interfaces:**
- Consumes: Task 2's verifier signature.
- Produces:
  - `FormDeps.verifyCaptcha?: (form: FormData, action: CaptchaAction) => Promise<boolean>`
  - `<Captcha attempt action />`

- [ ] **Step 1: Write the failing tests:**
  - forms: each of the five forms calls the verifier with its own action. Use a table over `[form, action]`.
  - request-deps: the action reaches the inner verifier.
  - captcha component: the provider stub's `render` gets the `action` prop.
- [ ] **Step 2: Run** `bun run test tests/lib/auth tests/components/auth/captcha.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Pass `APP_URL` through the default `Source`; `env` already has it.
- [ ] **Step 4: Run** again, then `bun run typecheck && bun run check:arch`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(captcha): each form names its action`

### Task 4: Docs, ruling, e2e

**Files:**
- Modify:
  - The `dashboard-auth-methods` skill, §7.
  - `CHANGELOG.md`.
  - `docs/superpowers/specs/2026-12-17-captcha-design.md` (Review section).
  - The e2e test-keys run, only if the real answer differs from what Task 2 assumed.

- [ ] **Step 1:** Run the real-Turnstile e2e flow with the test keys in the `e2e-pg` scratch app. Record the `hostname` and `action` that siteverify returned, by logging them in a throwaway local edit that is not committed. Expected: sign-in passes. If the test secret's answer would pass the checks anyway, keep the skip, and note in the test-secret JSDoc what the answer was.
- [ ] **Step 2:** Update skill §7. It must cover:
  - The hostname comes from `APP_URL`.
  - The five actions.
  - What is logged and what is not.
  - Test secrets skip the host and action checks.
  - The 5 s timeout.
- [ ] **Step 3:** In the original spec, strike the ruling "Tokens are not bound…" and replace it with "Superseded by 2026-12-17-captcha-hardening-design.md." Add the CHANGELOG entry.
- [ ] **Step 4: Full gate:** run e2e-pg, e2e-mongo, e2e-pgcf, e2e-d1 and plugin `bun run check`. Expected: all pass.
- [ ] **Step 5: Commit** `docs(captcha): hardening in the auth-methods skill, ruling superseded`
