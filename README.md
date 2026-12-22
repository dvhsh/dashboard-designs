# dashboard-designs

A Claude Code plugin that builds production dashboards and keeps them that way. Its house rules ship as architecture tests inside every app it generates, and a Playwright bench gates phone layout, accessibility and speed, so a rule that slips fails the build.

Stack: Bun, Next.js (App Router), React, Tailwind CSS, TypeScript, Biome, Vitest and better-auth.

## Install

In Claude Code, add this repo as a marketplace, then install the plugin from it:

```
/plugin marketplace add dvhsh/dashboard-designs
/plugin install dashboard-designs@dvhsh
```

The plugin expects these alongside it. The skills check for them and say what is missing.

- [superpowers](https://github.com/obra/superpowers)
- [modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance): `/plugin install modern-web-guidance@googlechrome`
- Context7 MCP, for current library docs
- shadcn MCP, for components

## What you get

- **30 skills.** One entry point (`dashboard-start`), then one skill per area: design, motion, data views, auth, i18n, accessibility and the rest (table below).
- **78 architecture checks** in `tests/architecture/` of every generated app. They cover folder layout, file headers, design tokens, motion values, cache scope, tenant scope, i18n keys, accessibility patterns and more, and run with `bun run test`.
- **A Playwright bench** with four gates: `bench:mobile` (phone layout and axe), `bench:a11y` (9 checks: axe, headings, keyboard walk, forced colors, reflow, text resize, text spacing, target size, popovers), `bench:speed` (compared against a saved baseline) and `bench:pseudo` (untranslated text in the `en-XA` test language).
- **Tests that ship with the app**: 287 test files in the templates, including a repository contract every database adapter must pass.
- **2 deploy targets and 3 databases** behind one `Repo` interface, in 4 supported pairs (see below).
- **Pages every app needs**: sign-in, invite-only register with the first account as admin, password reset, settings, security (password, devices, API keys), 404 and error pages, help pages in MDX, and an optional SaaS legal layer.

## Targets and data tiers

|                         | Coolify (Docker) | Cloudflare Workers    |
| ----------------------- | ---------------- | --------------------- |
| Postgres                | yes              | yes, through Hyperdrive |
| MongoDB                 | yes              | no (driver unreliable on Workers) |
| D1                      | no (Cloudflare only) | yes               |

Feature code only touches `getDb()` and `Repo`, so swapping a database is one adapter file. Coolify gets a Dockerfile, pino logs, Prometheus metrics, Redis KV and disk storage. Cloudflare gets `wrangler.jsonc`, Workers KV, R2 storage, Analytics Engine metrics and Workers AI.

## Example prompts

- "Build an admin dashboard for our support team on Postgres and Coolify."
- "Bring this Next.js dashboard up to standard." (runs the audit, then adopts skills one at a time)
- "Port this Create React App dashboard with MUI to the dashboard stack."
- "Add a records table with filters, CSV export and import."
- "Turn on passkeys and require two-factor for admins."
- "Make this app work in Spanish and German."
- "Prove this app meets WCAG 2.2 AA and write the accessibility statement."

## How the gates work

1. **Architecture tests.** `tests/architecture/architecture.test.ts` runs every rule against the app's own source. A violation names the file and the rule. Skills are told never to weaken a rule to get green; exceptions go in a reviewed allowlist.
2. **`bun run check`** in the app runs lint (Biome), typecheck, tests and a production build.
3. **`bun run bench`** builds the app if needed, starts it on a free port, then runs `bench:mobile`, `bench:a11y` and `bench:compare` with Playwright and axe. The speed bench fails when a page gets slower than its baseline.

The generated `.github` CI runs `bun audit`, lint, typecheck, tests with coverage and the build on every push. Run the bench locally before a release.

## Start here

Ask for a dashboard, or run the `dashboard-start` skill (or `bun scripts/audit.ts <folder>`). It looks at the folder and picks one of three paths: **create** a new dashboard, **improve** one already on the stack piece by piece (`dashboard-improve`), or **port** one from another stack against a parity checklist (`dashboard-port`).

## Skills


| Skill                  | What it does                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `dashboard-start` | Entry point: audits a folder and picks create, improve or port |
| `dashboard-improve` | Brings an existing house-stack dashboard up to standard one skill at a time, ranked by the audit |
| `dashboard-port` | Moves a dashboard from another stack: inventory, mapping, new app, parity checklist, switch |
| `dashboard-learn` | Turns notes on where the plugin fell short into an issue or a tested pull request, after a check for private names |
| `dashboard-governance` | LICENSE, AGENTS.md, CONTRIBUTORS.md, CHANGELOG, SECURITY, `.github` CI and templates; also every page reachable from the nav or a named parent link, `CacheScope` on every cached read, typed routes, no dashes in UI copy, and the Workers Cache Components verdict |
| `dashboard-stack`      | Latest Bun, Next.js, React and Tailwind CSS in a `src/` layout, with Biome, Vitest and architecture tests |
| `dashboard-design`     | Design rules: golden-ratio spacing and type, concentric radius, elevation, 60:30:10 colour, skeleton loaders |
| `dashboard-motion`     | Motion rules: golden-ratio durations, no-bounce springs, reduced motion, 40-odd shared motion patterns, a fenced expressive tier, and a `/motion` gallery |
| `dashboard-commands` | Command palette (⌘K: pages, page actions, record search, recents), one shortcut registry, `useShortcut`, `?` sheet |
| `dashboard-data-views` | Server-paged tables: URL filter and sort state, cached pages, offset and cursor pagers, empty states, `tabular-nums`, windowed rows, CSV export and previewed import |
| `dashboard-feedback` | Toasts with Undo, one screen-reader announcer, hold-to-confirm, danger dialogs, pending buttons |
| `dashboard-inputs` | Combobox, multi-select, date and date-range pickers and a file input on React Aria, posting plain `FormData` to server actions |
| `dashboard-uploads` | Private uploads with progress: ticketed PUT streaming into the target's storage, size and type limits enforced as bytes arrive, image signature checks, owner-only reads, a profile picture sample |
| `dashboard-notifications` | `notify()` into a per-person inbox, a polled bell with the unread count, `/notifications`, per-kind email settings and a notification email |
| `dashboard-workspaces` | Workspaces on better-auth's organization plugin: roles, invitations, a switcher, `/settings/workspace`, and `scopedRepo` with a `tenant-scope` rule so no query forgets its workspace |
| `dashboard-webhooks` | Outgoing webhooks per workspace: Standard Webhooks signatures, SSRF-safe URLs, retries with backoff from a cron route, a delivery log with Resend |
| `dashboard-jobs` | Background jobs on both targets: `enqueue()`, idempotency keys, a leased cron run with retries and housekeeping |
| `dashboard-legal` | SaaS legal layer behind `LEGAL=true`: terms, privacy, cookies, DMCA, sub-processors and refunds pages from config, cookie consent, an age floor and terms acceptance |
| `dashboard-mobile` | App shell with a phone drawer, sheets, touch rules, and a Playwright + axe bench that gates phone layout, accessibility and speed |
| `dashboard-charts` | Chart tokens checked for contrast, recharts line, area, bar and sparkline loaded lazily, toggle legends, keyboard tooltips, and a server-rendered summary and data table for every chart |
| `dashboard-streaming` | Live data in the query cache: server-sent events routes with heartbeat and cleanup, `useEventStream` with reconnect, poll fallback and hidden-tab pause, fetch-body stream reader |
| `dashboard-polish` | The finishing pass: one hue for every grey, tinted shadows, eased gradients, slashed zeros, hanging quotes, `svh` page frames, a link preview image, no thin text, focus rings kept |
| `dashboard-pages` | The pages every app ships: sign-in, register (first account is admin), one-time invite links, forgot and reset password, settings, security (password, devices, API keys), 404 and error pages |
| `dashboard-email` | Email through one `Mailer` with Resend by default: React Email templates on the theme's colours, password reset, optional email verification, emailed invites, a dev preview page |
| `dashboard-auth-methods` | Sign-in methods behind one `SIGN_IN` switch: passwords, passkeys (button and autofill), passkey-only sign-up and recovery by email, emailed sign-in links, TOTP two-factor (off, optional, admins or required) with backup codes, and an optional captcha (Turnstile, invisible or interactive) on the public auth forms |
| `dashboard-principles` | UI principles shipped as components and rules: `ScrollPeek` (closure), a data-backed `SetupChecklist` (Zeigarnik), `EmptyMessage` kinds, `InlineNotice` (banner blindness), and one primary action per page |
| `dashboard-a11y` | WCAG 2.2 AA with a proof per criterion: bench checks for keyboard, forced colors, reflow, text resize and spacing, and target size; a11y rules; an `/accessibility` statement, an ACR template and a manual screen-reader script |
| `dashboard-mdx` | Help pages as MDX in the repo, compiled at build time: `/help` and `/help/[slug]`, headings with anchors, code blocks with copy, `Callout`, `Kbd`, `Steps`, and Shiki highlighting with no highlighter in the browser or Worker |
| `dashboard-i18n` | Every string in `messages/<locale>/` through next-intl: English at today's URLs and other languages under `/<locale>/`, a remembered language cookie, a language menu, mail in the reader's language, the `en-XA` test language with `bench:pseudo`, and rules for JSX text, message keys and links. |
| `dashboard-performance` | Performance rules: TanStack Query cache, optimistic updates, cancelled search, virtual lists, images, fonts, hover prefetch, pointer-down |

## Configuration

Generated apps read their settings from the environment. Two files describe every key:

- [`templates/governance/.env.example`](templates/governance/.env.example): every key the app reads, grouped (app, auth, database, mail, captcha, storage, observability, security and proxy, legal, feature flags, build and bench). Each says what it does, whether it is required, its default, allowed values, how to generate secrets, and whether `next build` reads it. Copy it to `.env.local`.
- [`templates/target/cloudflare/.dev.vars.example`](templates/target/cloudflare/.dev.vars.example): the secrets a Worker reads under `wrangler dev`. In production they go through `wrangler secret put`.

`src/lib/env.ts` validates them at boot. `tests/env-examples.test.ts` fails when the examples, the compose files or `wrangler.jsonc` drift from what the templates read.

## Notes and giving fixes back

The skills can record where the plugin fell short: a workaround the agent had to make, or a result you corrected. It is off until you ask Claude Code to "turn on dashboard notes". Notes stay in `~/.dashboard-designs/` on your machine and are never sent anywhere; delete the folder to turn them off.

When you want to give something back, say "contribute my fix to dashboard-designs". The `dashboard-learn` skill turns a note into an issue or a tested pull request from your fork, checks it for the names of your private projects, and shows you everything before it posts. The check knows names, not descriptions, so read it before you say yes. [`references/notes.md`](references/notes.md) says what goes in a note.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the plugin gate, how to scaffold a test app from the templates, and the code rules. Agents working on this repo also read [AGENTS.md](AGENTS.md).

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md). Do not open a public issue.

## License

[MIT](LICENSE), by David Heffler ([@dvhsh](https://github.com/dvhsh)).
