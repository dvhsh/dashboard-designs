# dashboard-designs

A Claude Code plugin that builds a full dashboard base in one run: repo governance, stack, house rules and architecture tests, plus enforced UI/UX rules for design, motion, performance, commands and data views. Core features follow. Stack: Bun, Next.js, React, Tailwind CSS.

Work in progress, not released yet. The design is in [`docs/superpowers/specs/`](docs/superpowers/specs/).

## Install

```
/plugin install dashboard-designs --marketplace dvhsh/dashboard-designs
```

## Start here

Run `dashboard-start` (or `bun scripts/audit.ts <folder>`) first. It picks one of three paths: **create** a new dashboard, **improve** one already on the house stack piece by piece (`dashboard-improve`), or **port** one from another stack against a parity checklist (`dashboard-port`).

## Skills

| Skill                  | What it does                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `dashboard-start` | Entry point: audits a folder and picks create, improve or port |
| `dashboard-improve` | Brings an existing house-stack dashboard up to standard one skill at a time, ranked by the audit |
| `dashboard-port` | Moves a dashboard from another stack: inventory, mapping, new app, parity checklist, switch |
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

## Works with

These are required. The skills check for them and tell you what is missing.

- [superpowers](https://github.com/obra/superpowers)
- [modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance): `/plugin install modern-web-guidance@googlechrome`
- Context7 MCP, for current library docs
- shadcn MCP, for components (used from the design stage on)

## Activity

![Alt](https://repobeats.axiom.co/api/embed/ce69ed3fd83c5130c9daee5ce9d12e366b664651.svg "Repobeats analytics image")

## License

MIT
