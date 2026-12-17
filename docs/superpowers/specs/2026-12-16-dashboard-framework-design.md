# dashboard-designs: design

Date: 2026-12-16. Status: approved by David 2026-12-16.

## Intent

David builds dashboards over and over (cps dash, ANPR dashboard, EGC, tourney, trade). Every first draft needs a second pass: missing core features, a cleanup round, redone structure. Other skills are installed and it still happens, because none of them encode _his_ dashboard base.

`dashboard-designs` is a Claude Code plugin (public repo `dvhsh/dashboard-designs`) that one-shots a proper dashboard base: governance, stack, design system, and core features, wired so that dashboard-specific work adds on top without drift.

Success: run the plugin on an empty folder, get a repo that passes every gate (Biome, Vitest, typecheck, `design.md lint`, build) and has every core feature below, with no follow-up cleanup pass.

## Goals

- One orchestrated flow, in order: **governance, stack, design (UI kit), core, performance**.
- Every generated file follows the house rules (headers, JSDoc, folder map) from the first commit.
- One command registry drives the command palette, the dashboard's own MCP server, and instrumentation.
- Adaptable to the project: DB, hosting and auth provider details are adapters, never hardcoded.
- Self-improving: fixes David makes after a one-shot flow back into the plugin.
- Lean on other skills instead of copying them.

## Non-goals

- Not an npm package. Nothing to version and publish per dashboard (approach A, chosen).
- No dashboard-specific features (charts for X, pages for Y). The base stops at the shell and core.
- No hardcoded version numbers anywhere in the plugin.

## Anti-goals (failure even if it works)

- A base that needs a cleanup pass before real work starts.
- Plugin content that repeats generic advice already in superpowers, modern-web-guidance or shadcn.
- Templates that go stale: pinned versions, copied docs, outdated APIs.
- Auth or MCP control that lets an agent do what the user behind it cannot.

## Constraints

- Bun (latest), Next.js (latest), React (latest), Tailwind CSS (latest), TypeScript. "Latest" is resolved live at run time (`bun pm view <pkg> version`), and library docs come from Context7, never from memory.
- `src/` always. Top-level folders: `src/app`, `src/components`, `src/lib`, `src/constants`, `src/utils`. (`src/hooks`, `src/types` allowed when needed; nothing else at top level of `src/`.)
- `src/instrumentation.ts` and `src/proxy.ts` live at `src/` root by Next convention.
- Tests in a separate top-level `tests/` tree that mirrors `src/`. Never colocated.
- Biome for lint and format (no ESLint, no Prettier). Vitest for tests.
- better-auth is the auth standard.
- Redis is always present for caching, with an in-memory fallback for local dev and tests.
- Minimal dependencies: add one only when building it in-house is unreasonable (David's standing rule).

## Approaches considered

|                | Approach                                                                                   | Trade-off                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **A (chosen)** | Skills plus source templates the skill copies into the app; reference docs teach extension | Always latest, app owns its code, easy per-dashboard changes. Fixes do not auto-reach old dashboards (audit mode diffs against templates). |
| B              | Shared npm package plus thin skill                                                         | One fix reaches all dashboards, but a package to maintain, against the minimal-deps rule, customization needs escape hatches.              |
| C              | Template repo the skill clones                                                             | Simplest, but stale the day it stops being touched.                                                                                        |

David picked A: he does not want to maintain a package.

## Plugin layout

```
.claude-plugin/plugin.json
.claude-plugin/marketplace.json
skills/
  dashboard/             orchestrator: runs the five stages in order, with gates
  dashboard-governance/  stage 1
  dashboard-stack/       stage 2
  dashboard-design/      stage 3 (DESIGN.md + UI kit)
  dashboard-core/        stage 4 (auth, permissions, registry, palette, MCP, instrumentation, cache)
  dashboard-perf/        stage 5 (speed, caching, PWA, responsiveness)
  dashboard-audit/       existing app vs current templates and rules
  dashboard-learn/       self-improvement loop
templates/               source files copied into apps, grouped by stage
references/              house rules shared by all skills (headers, folder map, naming)
commands/                /dashboard-new, /dashboard-audit, /dashboard-learn
AGENTS.md CLAUDE.md README.md CHANGELOG.md CONTRIBUTING.md LICENSE (MIT)
```

Each stage skill also works alone (e.g. run `dashboard-perf` on an existing app).

## Skills it leans on

Declared in README as required or recommended; the orchestrator checks they are installed and says what is missing.

- **superpowers** (required): brainstorming for the dashboard's purpose, writing-plans, subagent-driven-development, verification-before-completion.
- **modern-web-guidance** (`modern-web-guidance@googlechrome`, required): stages 3 and 5 search and retrieve guides for forms, a11y, INP, streaming, container queries.
- **Context7 MCP** (required): every stage fetches current docs for Next, React, Tailwind, better-auth, shadcn, Biome, Vitest before writing code.
- **shadcn MCP** (required, configured in the app's `.mcp.json`): component discovery and install.
- **impeccable / audit / polish** (recommended): stage 3 visual quality.
- **dataviz** (recommended): charts in later dashboard work.

## Stage 1: governance

Every repo, private or public, gets:

- `LICENSE` (MIT for public, a proprietary "all rights reserved" notice for private; asks which).
- `AGENTS.md`: project rules, folder map, gates, house comment rules. `CLAUDE.md` contains only `@AGENTS.md`.
- `README.md`, `CONTRIBUTING.md`, `CONTRIBUTORS.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md` (Keep a Changelog + SemVer).
- `.github/`: `ci.yml` (install, Biome, typecheck, Vitest, `design.md lint`, build), `commitlint.yml`, PR template, issue templates, `dependabot.yml`, `CODEOWNERS`.
- `.commitlintrc.json`, `.editorconfig`, `.gitignore`, `.env.example`.
- Git: init, first commit, create GitHub repo (private by default) only after asking.

## Stage 2: stack

- `bun create next-app@latest` with TypeScript, Tailwind, App Router, `--src-dir`, `--use-bun`, no ESLint.
- Replace lint with Biome; add Vitest (+ jsdom, Testing Library) with `tests/` mirror, `tests/_helpers`, `tests/architecture` (rules as tests: folder map, no colocated tests, file headers present, no imports from `app/` into `lib/`).
- `packageManager` set to the installed Bun. Typecheck script. `@/*` maps to `src/*`.
- zod for env parsing (`src/lib/env.ts`), fails at boot on bad config.
- Scripts: `dev`, `build`, `start`, `lint`, `format`, `typecheck`, `test`, `check` (all gates).

### Comment rules (enforced from here on)

Every file starts with:

```ts
/**
 * @file cache.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description One line on what this file owns.
 * @whererun [SERVER|CLIENT|SHARED]
 */
```

Every export has JSDoc with `@param` / `@returns` where they apply. Comments explain why, not what. The architecture test checks headers; the final self-review checks JSDoc.

## Stage 3: design (UI kit)

- `DESIGN.md` at repo root, written to the google-labs-code/design.md spec (YAML tokens + prose, sections in spec order). Built from a short interview: brand, mood, density, light/dark.
- `bunx @google/design.md lint DESIGN.md` is a gate (token refs, WCAG contrast).
- Tokens export to Tailwind v4 CSS variables in `src/app/globals.css`; DESIGN.md is the only place tokens are edited.
- shadcn init (`components.json` targets `src/components/ui`), shadcn MCP in `.mcp.json`. Primitives only in `ui/`; app components in feature folders; shared building blocks in `src/components/shared/`.
- Shared building blocks taken from cps dash patterns: data table with virtual body and cursor pager, empty state, inline error, skeletons, confirm-danger dialog, reveal-once dialog, undoable removal, announcer region.
- App shell from ANPR: sidebar on large screens (state from cookie), top bar, bottom bar on phones, content max width, 40px minimum tap targets.

## Stage 4: core

### Auth and permissions

- better-auth with the DB adapter chosen for the project (MongoDB, or Postgres as a jsonb document store on `pg`; asks. Drizzle was dropped 2026-12-17). The adapter lives in one file, `src/lib/db/`.
- Plugins: `apiKey` (service keys, owned and scoped), `admin` + `createAccessControl` (roles and statements in `src/constants/auth/permissions.ts`), passkey optional.
- One `can(actor, permission)` check used by server actions, route handlers, the palette and MCP. An actor is a user session or an API key; a key never exceeds its owner's permissions.

### Command registry

`src/lib/commands/`: each command defined once:

```ts
defineCommand({
  id: "users.invite",
  title: "Invite user",
  permission: "users:invite",
  input: z.object({ email: z.email() }),
  run: async (input, ctx) => { ... },
});
```

Consumers, all generated from the registry:

- Command palette (cmdk, `src/components/nav/command-palette/`): grouped, keyboard-first, permission-filtered, navigation commands plus action commands, shortcuts from `src/constants/nav/shortcuts.ts`.
- MCP server at `src/app/api/mcp/route.ts`: every command becomes a tool with its zod schema; auth via session or API key; read-only resources for key data. Settings page "Connect an agent" issues a scoped key.
- Instrumentation: every command run gets a span, an audit log entry (actor, command, input redacted, result), and timing.

Adding a feature means adding a command; palette, agent control and tracing follow.

### Instrumentation

- `src/instrumentation.ts`: env check at boot, `onRequestError` hook, OpenTelemetry registration.
- `src/lib/observability/`: pino logger with redaction, request id, audit log, web-vitals reporting.

### Errors

Every failure ends in a toast, an inline error, or an error page. `error.tsx` per route group, `global-error.tsx`, `not-found.tsx`. `AppError` class in `src/lib/errors.ts`.

## Stage 5: performance

- Next `"use cache"` + `cacheTag` / `cacheLife`; named profiles in `src/constants/cache/profiles.ts`; one `invalidate()` helper.
- Redis-backed `cacheHandlers` (from cps dash: Redis store, memory store, selector), tag stamps shared across replicas.
- Streaming with Suspense boundaries and skeletons; `loading.tsx` where a route has slow data.
- `useOptimistic` for toggles and row edits.
- PWA: `manifest.ts`, hand-written service worker, `/offline` route, install prompt. modern-web-guidance has no service worker guide, so the plugin's reference owns that.
- Responsiveness: mobile first, container queries for panels, phone check with Playwright.
- Budget checks: bundle size, INP-sensitive patterns from modern-web-guidance.

## Self-improvement

`dashboard-learn` runs when David fixes something in a dashboard the plugin built (or on `/dashboard-learn`):

1. Name the problem and the fix.
2. Decide where it belongs: a template change, a rule in `references/`, a new architecture test, or a new gate.
3. Write the change in the plugin repo on a branch, with a CHANGELOG line, and show the diff for approval.

The orchestrator's last step asks "anything you'd have changed?" and routes answers to `dashboard-learn`. `dashboard-audit` then lets older dashboards catch up.

## Dependency budget

Avoid new dependencies. The base set is fixed in `references/dependencies.md`, each entry with a one-line reason:

- Runtime: next, react, react-dom, zod, better-auth, the chosen DB driver (mongodb, or pg), redis, pino, cmdk, `@modelcontextprotocol/sdk` (approved by David: protocol correctness beats hand-rolling).
- UI: whatever shadcn primitives pull in (radix-ui), sonner, motion (imported as `motion/react`, David's animation standard).
- Dev: typescript, tailwindcss, @biomejs/biome, vitest, jsdom, @testing-library/react, the in-memory DB for tests, @google/design.md.

Anything outside the list must be built in-house unless that is unreasonable, and then needs David's OK before it is added. The architecture tests fail on a `package.json` dependency missing from the list.

## Data layer

Generic and abstract. `src/lib/db/` exposes a small repository interface (`findById`, `findMany` with cursor paging, `insert`, `update`, `remove`, `transaction`) plus the better-auth adapter. Feature code never imports a driver; only `src/lib/db/adapters/<mongo|postgres>.ts` does, and an architecture test enforces that. Swapping the database means swapping one adapter file and its config.

## Adaptability rules

- DB: MongoDB or Postgres, asked per project, one adapter file.
- Hosting: Docker on Coolify by default; Cloudflare Workers via OpenNext as an option. Hosting choice changes only the deploy files and cache store selection.
- Redis: always present in production; memory store for dev and tests.

## Release plan

1. Repo, plugin manifest, `references/` house rules, `dashboard-governance`, `dashboard-stack`. (House rules ship first because the architecture tests check them.)
2. Orchestrator.
3. `dashboard-design`.
4. `dashboard-core`.
5. `dashboard-perf`, `dashboard-audit`, `dashboard-learn`.

Each step is a release; each is verified by running it on an empty folder and checking every gate passes.

## Calls made after the builder check (Claude's, David can override)

- **Data layer:** `src/lib/db/` holds the adapter plus a small repository interface (Mongo driver, or `pg` with jsonb document tables; see 2026-12-17-data-layer-design.md). Templates for anything that persists come in both variants. The audit log goes to the DB (queryable in a settings page) and to pino.
- **Gates on an empty folder:** tests run against an in-memory DB (mongodb-memory-server or PGlite) and the memory cache store. The env schema has a `test` mode. CI needs no service containers.
- **Templates and "latest":** each plugin release is verified by running it on an empty folder against the then-current versions. At run time the skill checks each API it copies against Context7 and fixes drift in place, then flags the drift for `dashboard-learn`.
- **Reference code:** templates are ported from the local cps dash (`~/Documents/dev/cps-sh/dash`) and ANPR (`~/Documents/dev/ANPR-chrome/dashboard`) code, with `@cps/*` SDK calls removed.
- **Hosting:** chosen in stage 2. v1 ships Docker on Coolify only; the Cloudflare variant comes later as its own release.
- **Agent auth on MCP:** agents send an API key as a bearer token. A signed-in user mints scoped keys from the "Connect an agent" page. There is no cookie auth on `/api/mcp`.

## Left to the builder

- Exact cmdk component composition, skeleton designs, test helper shapes.
- Which OpenTelemetry exporter is default (console in dev is fine).
- Template file split within each stage folder.

## Decisions 2026-12-16 (second session)

### Component structure (enforced by architecture tests)

- `src/components/ui/`: primitives (shadcn). No app knowledge, imports nothing from the app.
- `src/components/shared/`: building blocks used by two or more areas. Generic names and plain props (`AvatarCard`, not `UserAvatarCard`). Imports `ui`.
- `src/components/<area>/`: one folder per area of the app. Imports `ui` and `shared`, never another area. When a second area needs a component, it moves to `shared/` and is generalized.
- One component per `.tsx` file, exported or private. File name matches the component (`invite-user-dialog.tsx` exports `InviteUserDialog`).
- Route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) define only their default export and compose imported components.

### Caching (cps dash is the reference)

- `cacheHandlers.default` in `.mjs`: Redis when `REDIS_URL` is set, in-memory LRU otherwise; keys namespaced by build id; tag stamps shared across replicas.
- Default is scoped caching: every `"use cache"` function in `src/lib/**` takes a `CacheScope` (`org`, `user`, `platform`); `user` carries an HMAC of the user id. Scopes are built from the better-auth session and permissions.
- Architecture test fails on a cached function without a scope parameter, or one that reads session, cookies or headers inside the cache boundary.
- Named `cacheLife` profiles in `src/constants/cache/profiles.ts`, kept equal to `next.config` by a test. Tags from one `cacheTag(entity, scope)` builder. Invalidation: `updateTag` in server actions, `revalidateTag` in route handlers.

### Performance measurement

- `bench/` (from cps dash): Playwright LCP/CLS per key page against a committed baseline (LCP p25 regresses when >10% and >20 ms worse; CLS median grows); re-render counts per interaction with bippy (any growth fails); per-route JS bundle size from build output against the baseline (new).
- `bench:compare` exits 1 on regression, locally and in CI. Baseline changes only in its own commit with the reason.
- Field data: `web-vitals` reported to the observability log (lands with the observability stage).
- Approved: `playwright`, `bippy` (dev), `web-vitals` (runtime).

### Order

David sets the order. The base comes first and is strengthened from his other projects before any UI skills.
