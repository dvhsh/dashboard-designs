---
name: dashboard-legal
description: Use when a dashboard-designs app is offered to the public as a SaaS (not a private or internal dashboard) and needs its legal layer - terms of service with acceptable use, a privacy policy, a refund policy, cookie consent, an age floor, DMCA, GDPR and CCPA notices, a sub-processor list, terms acceptance at sign-up and again when terms change. Triggers on "terms of service", "privacy policy", "cookie banner", "cookie consent", "GDPR", "CCPA", "DMCA", "age restriction", "13+", "refund policy", "acceptable use", "sub-processors", "legal pages", "SaaS launch".
---

# Dashboard legal (SaaS mode)

A private or internal dashboard skips this skill. A dashboard offered to the public turns it on with `LEGAL=true`. With it off, nothing shows: no banner, no checkbox, no gate, and every legal page answers 404.

**Not legal advice.** The templates are plain-language starting points. Have counsel review them, and the facts in your env, before launch. They say so in a comment at the top of each file, and in a development-only notice on each page, never to your users.

## Turn it on

| Env | Use |
|---|---|
| `LEGAL=true` | Legal mode |
| `LEGAL_COMPANY` | Who the pages name (required) |
| `LEGAL_CONTACT` | Where legal and privacy requests go: an email (required) |
| `LEGAL_ADDRESS` | A postal address, if you publish one |
| `LEGAL_DMCA_CONTACT` | The DMCA agent (defaults to the contact) |
| `LEGAL_MIN_AGE` | The age floor, 13 to 21 (default 13) |
| `LEGAL_REFUNDS=true` | You charge: adds the refund policy |
| `LEGAL_REFUND_DAYS` | The refund window, in days (default 14) |
| `LEGAL_HOSTING` | On Coolify, the host for the sub-processor list: `Name|privacy link` |
| `LEGAL_VERSION` | The terms' effective date. Change it, and everyone accepts again, so change it only for changes that matter. |

## What it adds

- **`/legal/terms`** (with acceptable use), **`/legal/privacy`** (GDPR rights, the CCPA "we do not sell or share" statement, the age floor), **`/legal/cookies`** (with the consent switch), **`/legal/dmca`**, **`/legal/subprocessors`** and, with refunds, **`/legal/refunds`**.
  - The text is MDX in `src/content/legal/`. Edit it there.
  - Facts are filled by `<Company />`, `<Contact />`, `<DmcaContact />`, `<Address />` and `<MinAge />`, so nothing is invented.
  - The sub-processor list comes from config (`src/lib/legal/subprocessors.ts`). Add a row when you add a service.
- **Cookie consent.**
  - A banner asks once: Essential only, or Accept analytics. Essential cookies (session, locale, the choice itself) need no consent.
  - The `consent` cookie lasts a year, is `SameSite=Lax`, and `Secure` on https.
  - Web vitals are measured only with analytics consent (`mayMeasure`). The footer's Cookie settings link changes the choice.
- **The age floor and terms at sign-up.** Register shows one required box: "I am {age} or older and accept the Terms of Service and the Privacy Policy". The acceptance is stored with the terms version (`legal_acceptances`).
- **Re-acceptance.** When `LEGAL_VERSION` changes, the dashboard sends each person to `/legal/accept` first.
- **Rights.** GDPR and CCPA requests are served by what already exists: Download my data, Change email, and Delete account (`dashboard-pages`).
- **Footer links** to Terms, Privacy and Cookie settings in the app shell.

## Before launch

- Counsel has reviewed every template and your env facts.
- `LEGAL_HOSTING` is set (Coolify), and the sub-processor page lists every service you use.
- Your DMCA agent is registered with the US Copyright Office, if you serve the US.
- If you add tracking, ads or data sharing, the privacy template's "we do not sell or share" lines have been rewritten.

## Rulings

- The banner shows to everyone, with no region detection. That is simpler and compliant everywhere.
- Consent is read in the browser, because reading cookies in the root layout would make every page dynamic.
- A refund policy is text. Charging is your app's.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
