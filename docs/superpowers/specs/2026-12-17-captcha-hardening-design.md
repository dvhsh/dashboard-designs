# Captcha hardening: design

Date: 2026-12-17 · Branch: `feat/dashboard-captcha-hardening` · Tier: data (`templates/data/common`) · Follows: `2026-12-17-captcha-design.md`

## Intent

A pass over David's other apps (cps-sh/dash, api.cps.sh, dokimasia's worker) found three things their Turnstile code does that ours does not. Each one closes a way the shipped captcha can fail badly or be bypassed:

1. A hung siteverify call hangs sign-in. dokimasia and api.cps.sh stop waiting after 5 seconds.
2. A misconfigured secret fails every sign-in and leaves nothing in the logs. cps dash reports through `reportError`, and api.cps.sh logs Cloudflare's error codes.
3. A token solved on one form, or on another site sharing the site key, passes on any of our forms. dokimasia's `turnstileOk` checks `hostname` and `action`.

## Goals

- Siteverify gets 5 seconds. A timeout answers false, the same as any other network failure.
- Failures that point at the operator (a bad secret, Cloudflare down, a timeout) reach `reportError` at `error`, with Cloudflare's error codes. No token and no secret is ever logged.
- Each covered form sends its own action, and the server accepts a token only when its action matches and its hostname is `APP_URL`'s host.

## Non-goals

- No retry of siteverify, so no `idempotency_key` (cps dash sends one; it only matters with a retry).
- No disabled submit button until a token arrives. The original spec's ruling stands.
- No new provider.

## Anti-goals

- Logs flooded by bots. A bad, expired or reused token is the person's or bot's failure, not the operator's: it is not logged.
- A dev or e2e run that breaks because Cloudflare's test keys answer with a dummy hostname or action.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | `verify` returns the siteverify facts (`success`, `hostname`, `action`, `codes`). `captchaVerifier` in `config.ts` checks the host and action and logs. | Checks and logging live once, server-side, for every provider. The provider file stays `[SHARED]` with no server imports. |
| B | Each provider checks the host and action and logs inside `verify` | Each new provider repeats the checks, and `turnstile.ts` would need a server-only logger. |

## Design

### Provider interface (`provider.ts`)

```ts
/** What the service said about a token. Network failures and timeouts come back as success: false with code "network". */
export type CaptchaOutcome = { success: boolean; hostname?: string; action?: string; codes: string[] };

verify: (secret: string, token: string, ip?: string, fetcher?: typeof fetch) => Promise<CaptchaOutcome>;
render: (el, { siteKey, mode, locale, action, onToken }) => () => void;   // action added
```

`CaptchaRenderOptions` gains `action: CaptchaAction`.

### Actions (`constants/captcha.ts`)

`CAPTCHA_ACTIONS = ["sign-in", "register", "forgot-password", "magic-link", "lost-passkey"] as const`, with `type CaptchaAction`. All are under Turnstile's 32-character limit and use only `[a-z-]`.

### Turnstile (`turnstile.ts`)

- `render` passes `action` to `turnstile.render`.
- `verify` passes `signal: AbortSignal.timeout(CAPTCHA_VERIFY_TIMEOUT_MS)` (5000, in `constants/captcha.ts`). It returns `{ success, hostname, action, codes: data["error-codes"] ?? [] }`. A thrown fetch, an abort or a non-200 status returns `{ success: false, codes: ["network"] }`.

### Server check (`config.ts`)

- `captchaVerifier` returns `(form, headers, action) => Promise<boolean>`. It passes only when `success` is true, `hostname` equals `new URL(APP_URL).hostname`, and `action` equals the expected one.
- Test secrets: when the secret is one of Cloudflare's documented test secrets (`TURNSTILE_TEST_SECRETS` in `constants/captcha.ts`), the host and action checks are skipped. Those keys answer with a dummy hostname. The builder confirms what they answer against the real siteverify once, in e2e, and the test notes it.
- Logging: `reportError("error", "captcha check failed", { area: "auth/captcha", codes })` when the codes include `network`, `missing-input-secret`, `invalid-input-secret` or `internal-error`. Every other failure (bad, expired or reused token, host or action mismatch) is not logged. `Source` gains `APP_URL`, and `reportError` is injectable for tests.

### Forms (`forms.ts`, `request-deps.ts`)

- `FormDeps.verifyCaptcha` becomes `(form: FormData, action: CaptchaAction) => Promise<boolean>`.
- `captchaPassed(deps, form, action)`. Each of the five forms passes its own action.
- `request-deps.ts` forwards the action.

### Widget (`captcha.tsx`)

`<Captcha attempt={state} action="sign-in" />`. Each of the five forms passes its action.

### Tests

- `turnstile.test.ts`:
  - `verify` passes an abort signal, and a fetcher that rejects with `AbortError` gives `codes: ["network"]`.
  - `error-codes` come through.
  - `render` passes `action`.
- `config.test.ts`:
  - The wrong hostname fails, and so does the wrong action.
  - The right pair passes.
  - A test secret skips both checks.
  - `invalid-input-secret` and `network` are reported; `invalid-input-response` and a host mismatch are not.
  - No call to the reporter contains the token or the secret.
- `forms.db.test.ts`: each form hands its own action to the verifier. This extends the existing captcha describe.
- e2e: the existing real-Turnstile run with test keys stays green.

### Docs

- `dashboard-auth-methods` §7:
  - The hostname comes from `APP_URL`, so a site key used on several hosts needs each app's own `APP_URL`.
  - What is logged and what is not.
  - Test secrets skip the host and action checks.
- CHANGELOG.
- The original spec's Review section: the ruling "Tokens are not bound to a form `action` or `hostname`" is struck, with a line pointing here.

## Left to the builder

- Whether `CAPTCHA_ACTIONS` keys are the form names or a map from form to action, as long as the strings are the ones above.
- How the timeout is injected for tests (a parameter, or the fetcher seeing `init.signal`).

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- A good token for another host or form failed without a word. An app also served on www or a preview domain refused every sign-in there and logged nothing. Such a mismatch is now reported at `warn` with the token's hostname and action and the expected pair (`config.test.ts`). The skill says to redirect other hosts to `APP_URL`'s.
- `bad-request` means our request was malformed, so the operator must fix it. It joins the reported codes (`config.test.ts`).
- `error-codes` that are not a list crashed the check into a 500. They now come back as none (`turnstile.test.ts`).

Rulings on the rest:

- A test secret in production is not warned about. The `1x` secret passes every token, so the binding check would add nothing there. Spotting a test key in production belongs to the operator's env review, and the skill names the test keys.
- Cloudflare's test secret answers `hostname: "example.com"` with no action, checked live against siteverify. That is why the skip exists.

No deferred minors.
