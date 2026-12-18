# Captcha: design

Date: 2026-12-17 · Branch: `feat/dashboard-captcha` · Tier: data (`templates/data/common`) plus the stack's CSP

## Intent

Bots hit the forms that create accounts, guess passwords and send mail. A data-tier app can put a captcha in front of those forms. It is optional: most apps start without one, and an app that never sets the keys pays nothing (no script, no check, no CSP change). David runs Cloudflare Turnstile everywhere, so Turnstile is the one provider that ships. Another service is one file behind a small interface.

## Goals

- Captcha on sign-in, register (including register from an invite), forgot-password, magic-link send and lost-passkey: every public form that signs in, creates an account or sends mail.
- Off unless keys are set. On means every covered form requires a valid token, checked on the server before any auth call.
- `CAPTCHA_MODE=invisible|interactive`. Invisible shows nothing unless the provider needs the person. Interactive always shows the widget.
- A `CaptchaProvider` interface and a registry, so adding hCaptcha or reCAPTCHA is one file and one registry line.

## Non-goals

- No adapters beyond Turnstile. The interface is documented; nobody runs an untested adapter.
- No captcha on signed-in forms (2FA codes, change password, settings). They already sit behind a session and rate limits.
- No better-auth `captcha` plugin. Our forms are server actions that call `auth.api` directly, so the plugin's endpoint hooks never see them.
- No captcha in the proxy. It cannot read form bodies.

## Anti-goals

- A captcha that blocks a real person with no way forward. A failed check shows a translated message and a fresh widget; the person can try again.
- Loading a third-party script on pages that do not need it. The script loads only where `<Captcha />` renders.
- Network calls in unit or component tests.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Verify in `forms.ts` through an injected `verifyCaptcha` in `FormDeps` | Covers every server action; tests inject a fake. We own ~100 lines. |
| B | better-auth `captcha` plugin | Free, but server actions bypass its endpoint hooks, so it guards nothing we use. |
| C | Proxy check | Proxy has no form body. Would need a separate token endpoint. |

David picked A, and option 2 for providers (Turnstile only, plus the interface).

## Design

### Env (`src/lib/env.ts`, data tier)

| Var | Value | Default |
|---|---|---|
| `CAPTCHA_PROVIDER` | `turnstile` (registry keys) | `turnstile` |
| `CAPTCHA_SITE_KEY` | public key | unset |
| `CAPTCHA_SECRET_KEY` | secret | unset |
| `CAPTCHA_MODE` | `invisible` \| `interactive` | `interactive` |

Both keys unset: captcha off. One set without the other: env parsing fails with a message naming the missing one. The site key reaches the client as a prop from a server component, not through `NEXT_PUBLIC_*`, so one build serves any key.

### `src/lib/captcha/`

- `provider.ts`: the interface.

  ```ts
  type CaptchaMode = "invisible" | "interactive";
  type CaptchaProvider = {
    /** Script URL, loaded once on pages that render <Captcha />. */
    script: string;
    /** CSP sources this provider needs. */
    csp: { script: string[]; frame: string[]; connect: string[] };
    /** Draws the widget into el; calls onToken with each new token, and with "" when one expires. Returns reset. */
    render: (el: HTMLElement, opts: { siteKey: string; mode: CaptchaMode; locale: string; onToken: (t: string) => void }) => () => void;
    /** Server side: true only for a valid, unused token. */
    verify: (secret: string, token: string, ip?: string) => Promise<boolean>;
  };
  ```

- `turnstile.ts`: `render` calls `turnstile.render` with `appearance: "interaction-only"` for invisible and `"always"` for interactive, `language` from the locale (en-XA maps to `en`), and `theme: "auto"`. `verify` POSTs `secret`, `response` and `remoteip` to `https://challenges.cloudflare.com/turnstile/v0/siteverify` and reads `success`. A network error or non-200 answers false (fail closed). Invisible versus managed is also a property of the sitekey in the Cloudflare dashboard; the skill says so.
- `providers.ts`: `CAPTCHA_PROVIDERS: Record<string, CaptchaProvider>` with `turnstile`. Env validates `CAPTCHA_PROVIDER` against its keys.
- `config.ts`: `captchaConfig()` returns `{ provider, siteKey, mode } | null` for pages, and `verifyCaptcha(form, headers)` for `FormDeps` (null config: always true).

### Client: `<Captcha />` (`src/components/auth/captcha.tsx`)

- Props: `config` from the page (null: renders nothing).
- Loads the provider script once, renders into a div, keeps the token in a hidden `<input name="captcha">`.
- Resets when the form state comes back with `errors.CAPTCHA` or any error, because a token is single-use. Re-render after a failed submit yields a fresh token.
- Invisible mode takes no layout space until the provider shows a challenge. Interactive reserves the widget's height so nothing shifts.
- The submit button stays enabled. A submit without a token gets `errors.CAPTCHA` from the server, which reads as "Confirm you're human, then try again."

### Server: `forms.ts`

- `FormDeps` gains `verifyCaptcha?: (form: FormData) => Promise<boolean>`. Unset means off (tests that don't care stay unchanged).
- `signInForm`, `registerForm`, `forgotPasswordForm`, `magicLinkForm`, `lostPasskeyForm`: after the rate limit, before validation that reveals anything and before any auth call or mail, call it; false returns `{ error: "errors.CAPTCHA" }`, field values kept.
- `formDeps()` in `actions.ts` wires the real verifier with the client IP from the request headers.
- Forgot-password keeps its minimum response time on the captcha-failed path too, so timing tells nothing.

### CSP (`stack/src/constants/security-headers.ts`)

The header is static and built at build time. When captcha keys are present at build, the provider's `csp` sources join `script-src`, `frame-src` and `connect-src`. Turnstile: `https://challenges.cloudflare.com` in all three. No keys: header unchanged. The stack stays captcha-agnostic: it takes extra sources from a hook the data tier fills (`EXTRA_CSP` in `security-headers.ts`, filled from `src/lib/captcha/csp.ts`), so the stack builds without the data tier.

### Messages

`errors.CAPTCHA`, and `auth.captcha.label` (the widget's region label). No other copy: the widget draws its own.

### Tests

- `tests/lib/captcha/turnstile.test.ts`: verify posts the right body (injected `fetch`); `success: false`, non-200 and a thrown fetch all answer false.
- `tests/lib/captcha/config.test.ts`: null with no keys; env rejects one key alone and an unknown provider.
- `tests/lib/auth/forms.test.ts`: each of the five forms returns `errors.CAPTCHA` and makes no auth call and sends no mail when the verifier says false; passes through when true; missing token (empty field) is false.
- `tests/components/auth/captcha.test.tsx`: renders nothing with null config; writes the token to the hidden input; resets after an error state. Provider stubbed.
- `tests/constants/security-headers.test.ts`: sources added only when configured.
- e2e and benches: Cloudflare's always-pass test keys (`1x00000000000000000000AA` / `1x0000000000000000000000000000000AA`), set in the scratch app's env for one auth flow, so the real widget and siteverify run once. Default runs stay captcha-off.

### Docs

- `dashboard-auth-methods` skill: a "Captcha" section (turn on, modes, the dashboard sitekey setting, add a provider, test keys).
- `.env.example`, README feature list, CHANGELOG, `references/folder-map.md`.
- No new dependency: the provider script loads from its own CDN and verify uses `fetch`.

## Left to the builder

- Exact file split inside `src/lib/captcha/` if the one-component-per-file and header rules push for it.
- How `<Captcha />` learns the form failed (form state prop vs. a key bump), as long as each failed submit gets a fresh token.
- Placement of the widget in each form (above the submit button is the default).

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- better-auth's own `/sign-in/email`, `/request-password-reset` and `/forget-password` skipped the captcha over HTTP. With captcha on they answer 404 (`auth.db.test.ts` "captcha on").
- Keys set at runtime but not at build locked everyone out without a word. The build stamps `CAPTCHA_BUILT_SITE_KEY`; a different runtime key throws "rebuild with the captcha keys set" (`config.test.ts`).
- Non-English locales went to Turnstile as-is and could break the widget. English asks for `en`; every other locale gets `auto` (`turnstile.test.ts`).
- A blocked script left every submit failing with no reason. The form now shows `auth.captcha.blocked` (`captcha.test.tsx`).

Rulings on the rest:

- Tokens are not bound to a form `action` or `hostname`. A token works once, and the site key is already bound to its hostnames in the Cloudflare dashboard.
- The effect cleanup empties the widget's box and does not call `turnstile.remove`. The stale widget's callback only sets state on an unmounted component.
- In invisible mode, a submit that beats the token gets the captcha message, then a fresh token. Disabling the shared `SubmitButton` would touch every form for a split-second case.
- An unknown `CAPTCHA_PROVIDER` gives an empty CSP at build and throws at render. The render error names the bad value.
- Passkey sign-in has no captcha. A passkey already proves a person with a device; the skill says so.
- The extra test gaps (reset clears the field, a late `ready()`, lost-passkey and magic-link timing) cover paths whose code is shared with tested ones.

No deferred minors.
