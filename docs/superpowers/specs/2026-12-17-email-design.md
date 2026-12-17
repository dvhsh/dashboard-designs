# Email: a mailer, React Email on the theme, reset, verification, emailed invites

David asked to "work on emails and react email within our themes": provider-agnostic, with Resend as the default ("i almost always use resend"). He picked the mail layer plus the flows that need it (option 2), a small interface with the official `resend` SDK behind it, and passkeys as the next phase, after the mailer.

## Intent

The pages phase left password reset, email verification and emailed invites out because there was no mailer. This phase adds one: a `send()` interface any provider can fill, Resend wired by default, and templates in React Email that use the app's own colours. Then it turns on the three flows. Passkeys come next and will use reset email as their recovery path.

## Goals

- **Mailer** `src/lib/mail/`: `Mailer = { send(message: MailMessage): Promise<MailResult> }`. `MailMessage` holds `to`, `subject`, `react` (a React Email element) and an optional `replyTo`. `send` renders both HTML and plain text.
- **Providers:**
  - `resend`: the `resend` SDK.
  - `log`: dev with no key. It logs the recipient, the subject and a `/dev/emails` link, never the body or a token.
  - `memory`: for tests. It records every message.
  - `getMailer()` picks `resend` when `RESEND_API_KEY` is set, otherwise `log`. Production without a key fails env validation unless `MAIL_DISABLED=true`.
- **Env:** `RESEND_API_KEY` (optional), `MAIL_FROM` (for example `App <noreply@example.com>`; required whenever a key is set). Both are validated in `src/lib/env.ts`.
- **Theme:** `src/lib/mail/theme.ts` turns the `theme.css` light tokens (surface, fg, muted, accent, accent-fg, border) into hex. A test fails when the tokens and the hex drift apart. Emails use light mode only. They use the system font stack, a 560 px column and the `PWA_APP` name.
- **Templates** `src/emails/`, built on a shared `EmailLayout`:
  - `reset-password`
  - `verify-email`
  - `invite`
  - `password-changed` (a notice sent after a change or a reset)
- **Password reset:**
  - `/forgot-password` asks for an email and always answers "If that email has an account, we sent a link." It is rate limited under `AUTH_FORM_LIMIT`.
  - `/reset-password?token=` takes a new password (`PASSWORD_MIN`).
  - Both pages use better-auth's `sendResetPassword` and `resetPassword`. A reset revokes every session.
  - Sign-in gains a "Forgot password?" link.
- **Verification:** `REQUIRE_EMAIL_VERIFICATION` in `src/constants/auth.ts`, false by default. When it is true, sign-up and invite registration send `verify-email`, and sign-in refuses an unverified account with "Check your email to verify your account" plus a Resend link. The first account (bootstrap) counts as verified.
- **Emailed invites:** the invite panel gains "Email the link". It is enabled only when the invite names an email. The link is shown once either way, as today.
- **Audit:** `mail.send` and `mail.fail` record the template name and the recipient's domain only, never the address or a token.
- **Preview:** `/dev/emails` lists every template with sample data. It is a 404 in production.
- **Skill** `dashboard-email`: how to add a template, swap the provider, set up the domain (SPF, DKIM, DMARC at Resend) and test sending.

## Non-goals

Marketing or bulk email, queues and retries, inbound mail, open and click tracking, dark-mode email, localisation, passkeys (the next phase).

## Anti-goals

- A forgot-password form that reveals which emails exist.
- A token, an address or an email body in logs.
- A failed send that crashes the page. Reset still shows the same message; invites show "Couldn't send. Copy the link instead."
- A theme colour that drifts in email from the app.
- Code outside `src/lib/mail/resend.ts` importing `resend` (checked by an architecture rule, `mail-imports`).

## Approaches

- **A small `Mailer` interface with the official `resend` SDK behind it (picked by David).** He likes the SDK; the interface keeps every other provider one file away.
- A `fetch` transport with no SDK. It owns more code and is the second-best fit.
- Plain HTML strings with no React Email. Rejected: David asked for React Email, and the theme would drift.

## Constraints

House rules: arrow functions, file headers, JSDoc, tests mirror `src/`, no markup tests. **Approved new dependencies:** `resend`, `@react-email/components` (and its `render`). Mail and the flows live in `templates/data/common` (they need auth), and the theme conversion lives with it. Gates: four apps green, the pg build, the d1 OpenNext build (proves the SDK and render work on Workers), bench a11y and mobile. The bench and builds run with no key (`log`).

## Settled by Claude

- **Send inline with a 10 s timeout, no queue.** Transactional mail is one message per request. Cost if wrong: a slow provider slows the forgot-password response.
- **Verification is off by default.** Invite-only apps already trust the admin's invite.
- **`MAIL_FROM` has no default.** A guessed sender fails Resend domain checks anyway.
- **Plain text is generated from the same React tree** (`render(..., { plainText: true })`).

## Left to the builder

Exact copy, the layout details of `EmailLayout`, the sample data on the preview page.

## Review (2026-12-17)

Built as planned, with these changes:
- **Templates** live in `src/emails/` (new on the folder map), not `src/lib/mail/templates/`: `lib` may not import `components`, and a `lib` module would need a markup test.
- **Emailed invites** are an "Email the link to that address" checkbox on the invite form (ticked by default), not a button after creation, so the token never goes back to the server from the browser.
- **Unverified sign-in** says "Confirm your email first. We sent you a new link." and sends the link itself; there is no Resend button.
- **`/dev/emails`** stays behind sign-in.
- `@react-email/render` was dropped: `@react-email/components` re-exports `render`.

Fixed after review. Each fix has a test that failed first:
- **Inbox flooding:** forgot-password and blocked sign-in send at most 3 links an hour to one address (`MAIL_TO_LIMIT`, keyed on a hash), and answer the same past the cap.
- **Verification without mail:** `assertMailReady` refuses a production server with `REQUIRE_EMAIL_VERIFICATION` on and no Resend mailer.
- **First admin:** created confirmed in the same `createUser` write, so a failed second write cannot lock it out.
- **Forgot-password timing:** it never answers in under `FORGOT_MIN_MS` (300 ms).
- **`MAIL_DISABLED`:** the production check reads the parsed value, so `1`, `yes` and `on` work.
- **Password-changed notice:** sent after the response on both change and reset.
- **Reset errors:** only `INVALID_TOKEN` reads as an expired link; another 400 is a password field error.
- **Dev without a key:** the log mailer prints the first link outside production.
- **Spec drift:** the unverified sign-in copy above.
- **Timeout wording (copy, no test):** a failed invite email now says it "may not have been sent", since a timeout does not stop the provider.

No deferred minors.

