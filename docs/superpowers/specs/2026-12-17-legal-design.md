# Legal and compliance (SaaS mode): design

Date: 2026-12-17 · Branch: `feat/dashboard-legal` · Tiers: stack (pages, consent, config) and data (acceptance at sign-up) · Goal: `docs/superpowers/goal.md` phase 9b

## Intent

A dashboard sold or offered to the public needs a legal layer that a private one does not:

- terms with acceptable use
- a privacy policy
- a refund policy when it charges
- cookie consent
- an age floor
- DMCA, GDPR and CCPA notices
- a list of the third parties that handle people's data

Each app writes these from scratch, badly, at launch. The plugin ships them as an opt-in layer. Facts come from config, so nothing about a company is invented, and every template says it is a starting point for counsel, not legal advice.

## Goals

- **Off unless `LEGAL=true`.** When it is on, the env must name `LEGAL_COMPANY` and `LEGAL_CONTACT` (an email). These are optional:
  - `LEGAL_ADDRESS`
  - `LEGAL_DMCA_CONTACT` (defaults to the contact)
  - `LEGAL_MIN_AGE` (13)
  - `LEGAL_REFUNDS` (false)
  - `LEGAL_VERSION`, the effective date of the current terms (`YYYY-MM-DD`, set by the operator)
- **Pages under `/legal/[slug]`.** Each page shows its effective date, and every page answers 404 while `LEGAL` is off.
  - `terms`, which includes acceptable use
  - `privacy`, which includes GDPR rights, the CCPA "we do not sell or share" statement, and the 13+ floor
  - `cookies`, with the controls to change consent
  - `dmca`
  - `subprocessors`, generated from what is configured: the mail provider, the host, Turnstile and the database
  - `refunds`, only when `LEGAL_REFUNDS=true`
- **Cookie consent.** A banner offers Essential only or Accept analytics. Essential cookies (session, locale, consent itself) need no consent. The choice is stored in a `consent` cookie and honoured on the server: web vitals are reported only with analytics consent. The choice can be changed on `/legal/cookies`, which the footer links as "Cookie settings".
- **Age floor and terms acceptance at sign-up.**
  - Register asks for one checkbox: "I am {age} or older and accept the Terms and Privacy Policy". It is required.
  - The acceptance is recorded with the terms version.
  - When `LEGAL_VERSION` changes, a signed-in person meets `/legal/accept` before the dashboard, and accepting records the new version.
- **Footer links** (Terms, Privacy, Cookie settings) in the app shell and on the sign-in page, when on.
- **GDPR and CCPA rights** link to the features that already exist: download my data, delete account and change email.

## Non-goals

- Region detection, and showing the banner only in the EU. The banner is shown to everyone, which is simpler and compliant.
- A consent-management platform, IAB TCF strings, or a vendor-by-vendor cookie list. The template has only essential cookies and its own analytics.
- Payments. A refund policy is text: charging is the app's business.

## Anti-goals

- **Invented facts.** No company name, address, jurisdiction or law firm language beyond placeholders filled from config, and no claims about laws that apply. The templates are plain-language starting points.
- **Showing "not legal advice" to the app's own users.** That notice is for the operator: it lives in the skill, in a comment at the top of each template, and in a development-only banner on the pages.
- **Analytics before consent** while `LEGAL` is on.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Legal text as messages-free MDX in `src/content/legal/`, filled from config. Consent through a cookie read on the server. Acceptance in a data-tier collection. | Matches the help system and is reviewable as files. The server knows consent on first render. |
| B | Text in message files | Policy text as hundreds of message keys is unreadable for counsel. |
| C | A third-party consent and policy service (Termly, Iubenda) | Paid, and loads a script. |

## Design

- **Stack:**
  - `src/lib/legal/config.ts`: `legalConfig(env)` returns `LegalConfig | null`. Env parsing refuses `LEGAL=true` without a company or contact.
  - `src/lib/legal/subprocessors.ts`: `subprocessors(env, target)` returns `{ name, purpose, location, link }[]`.
  - `src/lib/legal/consent.ts`: `parseConsent(cookie)`, `consentValue(choice)`, `CONSENT_COOKIE`.
  - `src/content/legal/{terms,privacy,cookies,dmca,refunds}.mdx` and their `index.ts` registry. The MDX components are `<Company />`, `<Contact />`, `<DmcaContact />`, `<Address />`, `<MinAge />` and `<Effective />`, with the values passed in from config.
  - `src/app/[locale]/legal/[slug]/page.tsx`, where `legalPage(slug, config)` decides.
  - `CookieBanner` (client) and `ConsentControls` (client).
  - The root layout reads the consent cookie and renders the banner. It passes `analytics` to `WebVitalsReporter`.
  - `LegalLinks` in the app shell's footer.
- **Data:**
  - Collection `legal_acceptances { id: userId, version, acceptedAt }`.
  - `registerForm` requires `acceptLegal=on` when legal is on, and records the acceptance.
  - `needsAcceptance(userId, { db, version })`.
  - `LegalGate` in the dashboard layout redirects to `/legal/accept`, a data-tier page that records acceptance.
- **Messages:** the `legal` namespace holds the banner, controls, footer and accept page copy.

## Tests

- `config.test.ts`: off by default, on with the required fields, and refused without them.
- `subprocessors.test.ts`: it lists only what is configured.
- `consent.test.ts`: round trip. A missing or garbled cookie counts as no consent.
- `legal-page.test.ts`: every slug answers null while off, and refunds answers null without `LEGAL_REFUNDS`.
- Data:
  - `acceptance.db.test.ts`: a new version needs acceptance, and accepting clears it.
  - `forms.db.test.ts`: register without the checkbox is refused while legal is on, and passes while off.
- `web-vitals-reporter`: nothing is sent without analytics consent while legal is on. A component test if one exists, otherwise a lib test of the decision.
- No markup tests.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first, where the behaviour is testable.

Fixed:

- Critical: withdrawing consent did not stop measuring until a reload. Consent is now checked at every measurement and every send, and `saveConsent` signals the page. The data tier's `/api/vitals` also drops beacons without analytics consent while legal mode is on, so consent is honoured on the server as the spec promised (`save-consent.test.ts`, `consent.test.ts`).
- Critical: the sub-processor page could claim there were none. The host is always listed (`LEGAL_HOSTING=Name|link` on Coolify, Cloudflare on Workers), and so are a database or cache on another host (`subprocessors.test.ts`).
- The privacy template gains:
  - the controller's contact and address
  - legal bases per purpose
  - international transfers
  - concrete retention
  - the right to complain
  - children's data

  It also carries an operator comment: the "do not sell or share" statements must change if tracking is added.
- The DMCA template gains the agent's address, the six notice elements stated correctly, the counter-notice and restoration process, a defined repeat-infringer rule, and a note to register the agent.
- The refund window is `LEGAL_REFUND_DAYS` (default 14, `<RefundDays />`), not a hardcoded promise (`config.test.ts`).
- Deleting an account now removes its terms acceptance (`purge.db.test.ts`).
- `/legal/accept` asks for the age confirmation too, so people who signed up another way confirm it. The accept action redirects to the dashboard on the server, in the person's locale.
- The banner comes first in the page, so keyboard and screen-reader users meet it first.
- Minor, fixed:
  - `saveConsent` moved to `lib/legal/save-consent.ts`.
  - `LEGAL_CONTACT` is validated as an email.
  - Sub-processor keys are typed.
  - The dashboard adds the legal Suspense boundary only while legal mode is on.

Rulings on the rest:

- The legal check runs when the dashboard layout renders on the server, which is every full load. A person mid-session meets it on their next load. Server actions and API routes are not gated.
- Each dashboard render reads the session in up to three places. Session reads are cached by better-auth's cookie cache.
- A failure recording acceptance after sign-up leaves the person to meet the gate, which now also asks for their age.
- The consent switch renders unchecked for a moment before reading the cookie. A click in that moment saves an explicit choice, not a wrong one.
- Templates that reference a component the page does not pass fail on that page only. The pages pass all six, and adding one means adding it to `fill`.
- Changing `LEGAL_VERSION` asks everyone again. The skill says to change it only for changes that matter.

No deferred minors.

