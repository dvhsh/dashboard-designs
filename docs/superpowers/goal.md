Goal: finish dashboard-designs as a complete kit for building good dashboards, working autonomously phase by phase in ~/Documents/dev/dvhsh/dashboard-designs.

## Phases, in order

1. **Inputs.** Finish `feat/dashboard-inputs`: Tasks 6 and 7, then the review and the merge.
2. **Uploads.** Storage on R2/S3 through presigned URLs, size and type limits, a progress bar, and a hand-off from `FileInput`.
3. **Export and import.** CSV export of the current filtered table view. CSV import that previews and validates rows before it writes anything.
4. **Notifications.** An in-app inbox (bell, unread count, mark read) and per-user email preferences, built on the streaming and mail code.
5. **Account lifecycle.** Profile edit, email change with re-verification, account deletion, and a "download my data" export.
6. **Orgs and teams.** Workspaces, a member role per workspace, a workspace switcher, and invites per workspace. Every query is scoped to the tenant, and a check fails on any query that isn't.
7. **Outgoing webhooks.** Signed deliveries, retries with backoff, and a delivery log.
8. **Background jobs.** A queue for slow work (exports, bulk mail) that runs on every target (Node and Cloudflare).
9. **New, existing, or port.** Split the plugin's entry workflows into three paths:
   - **Create** a new dashboard.
   - **Improve** an existing one that already runs on this stack. The path audits the app against the plugin's skills and rules, produces a ranked migration plan, and adopts the plugin piece by piece, without a rewrite.
   - **Port** an existing dashboard whose stack doesn't match (another framework, router, ORM, auth or styling). The path inventories what the app does, meaning its pages, data, roles and flows, and maps each to the plugin's equivalent. It then scaffolds a new app from the plugin and moves features over in a ranked order. A parity checklist shows when the port is done, and the old and new apps run side by side until then.

   The README and the skill triggers route each kind of request to the right path. Test each path on a real fixture app.

9b. **Legal and compliance (SaaS mode).** This is an opt-in layer for dashboards sold or offered to the public. A private or internal dashboard skips it. It is switched on with a `LEGAL` (or `SAAS`) setting, and everything stays off without it. It covers:
   - **Cookie consent:** only non-essential cookies and analytics wait for consent. The session and locale cookies are essential. Consent is stored, can be changed, and is honoured on the server.
   - **Age gate:** 13+ (configurable) at sign-up, with a "you must be N or older" confirmation.
   - **Terms of Service** (with an acceptable-use section), a **Privacy Policy**, and a **Refund Policy** when the app charges.
   - **DMCA notice-and-takedown, GDPR and CCPA rights.** Access, export, deletion and correction reuse the account-lifecycle features, with "Do not sell or share" for CCPA.
   - **A third-party and sub-processor disclosure,** generated from what the app actually uses (Resend, Cloudflare, Turnstile, and so on).
   - **Legal pages as MDX,** through the help system: templated, versioned, with the effective date shown.
   - **Acceptance:** sign-up records which terms version was accepted, and a new version asks for acceptance again.
   - **Footer links.**

   Templates carry a clear "not legal advice: have counsel review" notice, and no invented company facts. Facts come from config.

10. **Optimization review.** Review everything for performance: bundle size per route, server and DB query costs, caching, render cost, and Workers limits. Fix what matters, and record what was measured before and after.
11. **Security review.** Review everything for security:
    - auth and session handling, CSRF, CSP
    - input validation, SSRF in uploads and webhooks
    - tenant isolation, rate limits
    - secrets handling, dependency audit
    - headers, and the mail and webhook signing

    Fix every finding with a test that fails first.
12. **Final review.** Review the whole plugin end to end. Scaffold one fresh app per target, run every gate and bench, read every skill for drift from the code, and fix what is found. The README and CHANGELOG must match what ships.
13. **UI pattern gaps.** Close the gaps from the 2026-12-17 UI checklist audit:
    - Rules in the design skill, each enforced where a check can catch it: sentence case for UI copy; more space above a heading than below it; text aligned on a shared baseline; long text left-aligned; body text at regular weight; tight headline line height; Delete kept away from Save.
    - Muted, less saturated status and accent colors in dark mode, checked by the existing contrast checks.
    - Shared-element transitions through the View Transitions API (list row to detail page), off under reduced motion.
    - Menu aim: a safe-triangle delay so a submenu stays open while the pointer moves toward it.
    - A `Disclosure` component for progressive disclosure (advanced settings, long details), keyboard and screen-reader correct.
    - Change highlighting: a short highlight on values and rows that change under the person, so they notice the change (respects reduced motion).
    - Phone navigation: a bottom tab bar for the top destinations, and a layered drawer for nested navigation.
    - Showy marketing menus (morphing, diagonal or page-drop navigation) are out of scope.

## How every build phase runs (house flow)

- Spec in `docs/superpowers/specs/`, then a plan in `docs/superpowers/plans/`, then a native build on a `feat/dashboard-<name>` branch.
- One Opus review of the whole branch. Then ONE fix pass: each fix has a test that fails first. Anything left unfixed becomes a ruling.
- The spec gets a Review section ending "No deferred minors."
- Merge `--no-ff` to main. Run `bun run check` plus the full four-app gate (e2e-pg, e2e-mongo, e2e-pgcf, e2e-d1). Delete the branch and update memory.
- Phases 10 to 12 are reviews, not features. Each still ends with fixes that have failing-first tests, a write-up in `docs/superpowers/reviews/`, and a merge.

## Autonomy

- Finish all of the work. Ask for no input at any point.
- Use your best judgment on every open question, including new dependencies (add them to `references/dependencies.md` with the reason). Write each call down as a ruling in the spec or ledger, and keep going.
- Answer a builder-check's questions yourself from the code.
- Merges to main and pushes to origin are pre-approved for this goal.
- The one hard limit: spend nothing. That means no paid services or runs, and no agent fan-outs beyond the single review agent per phase.

## Never

- Open `.env*`, credential files, `.dev.vars`, or `~/Documents/dev/cps-sh/atlas-credentials.env`.
- Run builds with anything but the inline dummy env.
- Run `rm` on variable paths without the `"${S:?}"` guard, a broad `pkill`, or `git stash` in scratch apps.
- Use the `function` keyword, skip file headers or JSDoc, write markup or BS tests, or put copy outside messages.

## Done when

All phases (including 9b and 13) are merged and pushed, and the final review's gate is green on all four apps plus the plugin. The last message is a report with one line per phase: the merge commit, the test counts, and the rulings that are worth a look.
