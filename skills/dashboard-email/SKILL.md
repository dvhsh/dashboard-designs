---
name: dashboard-email
description: Use when a dashboard-designs app sends email - password reset, email verification, invite emails, a password-changed notice, or a new template - or when choosing or swapping the provider (Resend by default, Postmark, SES, SMTP), styling an email to the theme, previewing templates, setting up a sending domain (SPF, DKIM, DMARC), or when mail does not arrive, env validation asks for RESEND_API_KEY or MAIL_FROM, or mail-imports fails. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages, dashboard-auth-methods, dashboard-principles, dashboard-a11y, dashboard-mdx and dashboard-i18n. Triggers on "email", "mail", "resend", "react email", "transactional email", "forgot password", "reset password", "verify email", "email verification", "invite email", "mailer", "MAIL_FROM", "SPF", "DKIM", "email template".
---

# Dashboard email

The app sends mail through one interface, `Mailer`, with Resend behind it by default. Templates are React Email components that use the app's own colours. Three flows send: password reset, email verification (off by default) and invite emails. `tests/architecture/rules/mail.ts` fails any file but `src/lib/mail/resend.ts` that imports `resend` (`mail-imports`). Never add an allowlist entry for it.

| File | Use |
|---|---|
| `src/lib/mail/types.ts` | `Mailer` (`name`, `send(message)`) and `MailMessage` (`to`, `subject`, `html`, `text`, `replyTo`) |
| `src/lib/mail/resend.ts` | `resendMailer`: the only file that imports the `resend` SDK |
| `src/lib/mail/log.ts` | `logMailer`: no key; logs the recipient's domain and the subject. In dev it also logs the first link, so a reset or invite can be finished without a key |
| `src/lib/mail/memory.ts` | `memoryMailer`: tests read `sent`; `memoryMailer(error)` fails every send |
| `src/lib/mail/index.ts` | `getMailer()`: Resend when `RESEND_API_KEY` and `MAIL_FROM` are set and `MAIL_DISABLED` is not, else log. `assertMailReady` refuses production with verification on and no Resend |
| `src/lib/mail/send.ts` | `sendMail(mail, { mailer, db })`: renders HTML and text, times out, audits; returns false instead of throwing |
| `src/lib/mail/messages.ts` | One builder per template (`resetPasswordMail`, `verifyMail`, `inviteMail`, `passwordChangedMail`) and `sampleMails` |
| `src/lib/mail/theme.ts` | `MAIL_TOKENS` (light values from `theme.css`) and `MAIL_COLORS` (hex) |
| `src/emails/` | The templates: `layout.tsx` (`EmailLayout`, `mailText`), `action.tsx`, one file per email |
| `src/constants/mail.ts` | `MAIL_TIMEOUT_MS` (10 s), `FORGOT_MIN_MS` (300 ms), `RESET_TTL_SECONDS` (1 h), `VERIFY_TTL_SECONDS` (24 h) |
| `/dev/emails` | Every template with sample data. A 404 in production |

## 1. Setup

| Env | Use |
|---|---|
| `RESEND_API_KEY` | A secret (`re_…`). Required on a production server unless `MAIL_DISABLED=true`. Unset in dev: mail is logged |
| `MAIL_FROM` | `App <noreply@your-domain>`, on a domain verified at Resend. Required whenever a key is set |
| `MAIL_DISABLED` | `true` lets production run without mail: reset and invite emails are not sent. Say so to your users |

1. At Resend, add the sending domain and the DNS records it shows: SPF and DKIM (TXT and CNAME). Add a DMARC record (`_dmarc`, start with `v=DMARC1; p=none`). Records go on the DNS provider, proxied off.
2. Make an API key with **Sending access** only, for that domain.
3. Set the key as a secret: a Coolify secret, or `wrangler secret put RESEND_API_KEY`. Set `MAIL_FROM` the same way, or as a plain variable.
4. Send yourself a reset from `/forgot-password`. Check that it arrives, that the link opens `/reset-password`, and that Gmail's "Show original" says SPF, DKIM and DMARC `PASS`.

## 2. What sends

| Email | When | Notes |
|---|---|---|
| `reset-password` | `/forgot-password` with an email that has an account | Sent after the response (`after()`), so an unknown email answers just as fast. The link opens `/reset-password?token=`, works once, for 1 hour. A reset signs out every session |
| `password-changed` | After a reset, and after a change on Security | Sent after the response. Links to `/forgot-password` in case it was not them |
| `verify-email` | A new account, when `REQUIRE_EMAIL_VERIFICATION` is true | The first account (the admin) is created confirmed. Sign-in refuses an unconfirmed account ("Confirm your email first. We sent you a new link.") and sends a fresh link |
| `invite` | An admin ticks **Email the link** on an invite that names an email | The link is still shown once to copy. A failed send says "The email may not have been sent. Copy the link instead." (a timeout does not stop the provider) |

- Forgot-password always answers "If that email has an account, we sent a link to reset the password." Never change it to say which. It never answers in under `FORGOT_MIN_MS`, so a real account (which writes a token) and an unknown email take the same time.
- One address gets at most 3 reset or confirm links an hour (`MAIL_TO_LIMIT`, keyed on a hash of the address), on top of the 10 a minute per IP. Past the cap the form answers the same and sends nothing.
- Reset and verification tokens are better-auth's. Invite tokens are `dashboard-pages`'s (hashed, one time).
- `sendMail` records `mail.send` or `mail.fail` with the template name, the recipient's domain and the provider. Never log or audit an address, a body or a link: links carry tokens.
- Sending happens in the request, with a 10 s timeout, and there is no queue or retry. A failure is logged and recorded; the page carries on.

## 3. Turning on verification

Set `REQUIRE_EMAIL_VERIFICATION = true` in `src/constants/auth.ts`. Do it only with working mail: without it, nobody new can sign in, so a production server with verification on and no Resend key refuses to start. Accounts made before the switch are unconfirmed. Mark them confirmed with better-auth's admin API, or they get a link on their next sign-in.

## 4. A new template

1. Add `src/emails/<name>.tsx`: export a `SUBJECT` and a component that wraps `EmailLayout`. Use `mailText` styles and `EmailAction` for the one button. Colours come only from `MAIL_COLORS`.
2. Add the name to `MailTemplate` in `send.ts`, and a builder in `messages.ts` that returns a `Mail`. Add sample data to `sampleMails`.
3. Send it with `sendMail(builder(to, …), { mailer: getMailer(), db })`. In `src/lib/auth/auth.ts` use the `mail` helper there.
4. Open `/dev/emails` to check it, then test the builder or the flow with `memoryMailer`. Do not test markup.

Rules for the email itself:

- One column, at most 560 px. System fonts. Light mode only, because email clients' dark modes are too inconsistent to target.
- Every link also appears as text under the button (`EmailAction`), and the plain-text part comes from the same tree.
- Write the subject as what happened or what to do ("Reset your password"). No exclamation marks. No raw error text.
- No images that carry meaning, and no tracking pixels.

## 5. Changing the theme

`MAIL_TOKENS` copies the light half of seven tokens from `src/app/theme.css`. `tests/lib/mail/theme.test.ts` fails when they differ, so change both together. The file is exempt from `raw-colors`, since email clients cannot read CSS variables.

## 6. Another provider

Write `src/lib/mail/<provider>.ts` that returns a `Mailer` (`name` and `send`), and pick it in `getMailer()`. Add its env keys to `src/lib/env.ts` and `.env.example`, and its package to `docs/dependencies.md` with David's OK. Keep the SDK import in that one file, as `mail-imports` does for `resend`. On Workers, use a provider with an HTTP API: SMTP needs TCP sockets.

## Check

```bash
bun run test tests/lib/mail tests/lib/auth tests/architecture
```

Then, with a real key on a test domain:
1. Open `/dev/emails` and read every template.
2. Request a reset for your own address and for one with no account. Both pages say the same thing, and only one email arrives.
3. Use the link, then use it again: the second time says it has expired or was used.
4. Make an invite with **Email the link** ticked, and register from the email.
5. On Workers, repeat step 2 after `wrangler deploy` to a preview.
