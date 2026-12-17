# Changelog

All notable changes to this plugin are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `dashboard-design` skill: golden-ratio spacing (4, 8, 12, 16, 28, 44, 72, 116 px), √φ type scale, concentric radius, four elevation levels with three-layer shadows, 60:30:10 colour roles in light and dark, skeleton loaders. Tokens in `src/app/theme.css`; `Surface`, `Card`, `Skeleton`, `CardSkeleton` and a sample `/overview` page.
- Architecture rules `arbitrary-values`, `raw-colors`, `spacing-scale`, `shadows` and `skeletons`.
- `dashboard-motion` skill: durations on φ (120, 190, 310 ms), one ease-out curve, springs without bounce, one reduced-motion rule, and 24 motion patterns in `src/components/shared/motion/` on `motion`. Theme switching (system, light, dark) through `light-dark()` colours and `ThemeScript`. Sample `/overview` activity panel.
- Architecture rules `motion-values`, `motion-imports` and `reduced-motion`.
- `dashboard-commands` skill: ⌘K command palette on `cmdk` (recent pages, `NAV` pages, page actions via `useCommandAction`, grouped record search through `/api/command-search`), one `SHORTCUTS` registry with `useShortcut`, a `?` shortcut sheet, `CommandButton` for touch, and checks for global key listeners, unknown shortcut ids and `NAV` hrefs without a page.
- `dashboard-data-views` skill: server-paged lists with the URL as state (`useUrlParams`, `parseListQuery` with safe defaults), a GET route per list with cached, cancellable, server-prefetched pages, `DataTable` (sort headers, `numeric` columns, stacked phone rows, empty and no-matches states, windowed body above 100 rows), `OffsetPager` and `CursorPager`, table primitives in `ui/`, and a sample `/records` page. Architecture rules `table-labels`, `raw-tables` and `url-writes`.
- `dashboard-feedback` skill: `announce` and one `AnnouncerRegion` (polite and assertive), an in-house toast store and `Toaster` (errors persist, timers pause on hover, focus and hidden tab), `useUndoToast` over a pausable `useUndoableRemoval`, a native `Dialog` primitive, `DangerDialog` with typed confirmation, `PendingButton` on `useTransition`, and row delete with Undo plus "Reset sample data" on `/records`. Search, palette, sortable list and field feedback announce through it. Architecture rules `live-regions` and `browser-dialogs`.
- `dashboard-mobile` skill: `AppShell` (skip link, sidebar on wide screens, Menu drawer on phones, both from `NAV`), `Sheet` on the native dialog (start, end, bottom with drag to close), 44 px touch targets on coarse pointers, and a `bench/` gate on Playwright and axe-core: `bench:mobile` (sideways scroll, overflow, tap targets, the drawer at three sizes), `bench:a11y` (WCAG A and AA, headings) and `bench:speed` (TTFB, LCP, click-to-content medians against a committed baseline). Architecture rules `viewport-units` and `hover-only`.
- `dashboard-charts` skill: categorical, sequential and diverging chart tokens in `theme.css` with a contrast test (3:1 on `surface-1` in light and dark), `LineChart`, `AreaChart`, `BarChart` and `Sparkline` on recharts behind `next/dynamic`, `ChartFigure` with a summary sentence and a **Show data** table rendered on the server, toggle legends, keyboard tooltips, UTC date formats, a traffic chart and stat sparklines on `/overview`, and `/admin/metrics` (Cloudflare) on `LineChart`. Architecture rules `chart-imports` and `chart-lazy`.
- `dashboard-streaming` skill: `src/lib/streaming/` with an SSE parser and writer, `mergeBySeq`, jittered backoff, `sseResponse` (headers that stop caching and proxy buffering, heartbeat, cleanup on abort, Node and Workers), `useEventStream` (writes into a query key, reconnects past the latest `seq`, polls while down, pauses on a hidden tab) and `readEventStream`; `StreamStatus`; the `/overview` activity list streams live from `/api/activity/stream`; the bench blocks stream routes. Architecture rule `stream-home`; `effect-fetch` exempts only `src/lib/streaming/`.
- `dashboard-governance` skill: `CacheScope` (`PUBLIC_SCOPE`, `roleScope`, HMAC `userScope`, `scopeOf`) in `src/lib/cache/`; `PARENT_LINKED` beside `NAV`; `typedRoutes` on, with `Route` on nav, `PrefetchLink` and `pageHref`; the Cloudflare target adds `/admin/metrics` to its nav. Architecture rules `no-dashes` and `reachability`; `cache-scope` also keeps secrets code from caching. Cache Components re-tested on Workers and kept off.
- `dashboard-polish` skill: a 17-item finishing pass. Neutrals take the accent hue, shadows take the neutral hue, `spotlight` and `shimmer` use eased stops, code and keys get slashed zeros, `::selection` and `mark` use the accent, quotes hang (`hang-quote`), button labels stay on one line, `AppShell` uses `min-h-svh`, and `src/app/opengraph-image.tsx` draws the link preview. Architecture rules `thin-text`, `preview-image` and `focus-ring`; `viewport-units` accepts `svh`.
- `dashboard-performance` skill: TanStack Query client cache with server prefetch, optimistic updates with rollback, debounced search that cancels old requests, `VirtualList`, `<Img>` (AVIF/WebP, blur, `sizes`; Cloudflare Images loader on Workers), `next/font` with a size-matched fallback, `PrefetchLink`, and pointer-down `Press`. Sample search and optimistic activity on `/overview`.
- Architecture rules `effect-fetch`, `raw-img`, `query-signal`, `img-sizes` and `font-loading`.
- Minimal `Input` and `Label` primitives in `src/components/ui/` (shadcn's replace them when added). `Press` gains `activateOn="pointerdown"` (mouse only); `useUndoableRemoval` keeps a row hidden until an async `onCommit` settles.
- Deploy target choice, `coolify` or `cloudflare` (`templates/target/`). Docker, pino, Prometheus `/api/metrics`, Redis Kv and disk storage move to the Coolify target; the stack keeps the `Logger`, `Metrics`, `Kv` and `Storage` types.
- Cloudflare target: `wrangler.jsonc`, OpenNext config, bindings module, console JSON logger, Workers KV Kv, Analytics Engine metrics, R2 storage, Workers AI helper with `POST /api/ai/summarize` (`ai:use`), and `/admin/metrics` charts read from the Analytics Engine SQL API.
- `d1` database variant: JSON document tables on D1, transactions as one atomic batch, shared contract tests on Miniflare.
- Architecture rules `cloudflare-isolation` and `no-node-only-on-workers`.
- Plugin manifest and single-plugin marketplace.
- `dashboard-governance` skill and templates (licence by visibility, AGENTS.md, CI, commitlint, dependabot, CODEOWNERS).
- `scripts/render.ts` template renderer that never overwrites.
- House rules in `references/` and architecture rules in `templates/stack/tests/architecture/`.
- `dashboard-stack` skill and templates: env parsing, Vitest projects, separate `tests/` tree.
- Stack skill: route props declared locally (TypeScript 7), `next typegen` before typecheck.
- Templates take the owner name and GitHub handle (`--owner`, `--github`).
- Observability (tier 3): pino logger with redaction that cannot throw, `reportError`, request ids on every `defineRoute` response, Prometheus metrics, `instrumentation.ts` with report-only process guards, `/api/health`, `/api/ready`, `/api/metrics`, `/api/client-error` and `/api/vitals`, `WebVitalsReporter`. New env key `LOG_LEVEL`; new permission `metrics:read`; new dev dependency `pino-pretty`.
- Security, deploy and PWA (tier 4): one static CSP and header set used by `next.config.ts` and the proxy, cookie-only `proxy.ts` with reasoned public paths, `Dockerfile` (Bun build, Node standalone, non-root, HEALTHCHECK) and `compose.yaml` per database with Redis, web app manifest, a service worker stamped per build with an offline page, and `THREAT-MODEL.md` in governance.
- Testing (tier 5): Vitest projects `unit`, `components` and `integration` (`*.db.test.ts`), tests pinned to `America/Los_Angeles`, `fetch` off in tests, one shared in-memory MongoDB replica set per run.
- Review fixes: inbound request ids reused only with `TRUST_REQUEST_ID=true`; `scrubSecrets` masks emails and mid-line `password=`; `/api/ready` no longer names what is down or logs every poll; a throwing metrics sink no longer breaks responses; API keys cannot call server actions or use better-auth's key write endpoints; `migrateAuth` reports its first failure.
- Architecture rule `arrow functions`: no `function` keyword in `src/` or `tests/` (generators exempt). Templates and scripts converted.
- Server edge templates (harvest 2a): env with production-only keys and a build-only skip, `AppError` envelope, Redis-backed `Kv` with a memory store for dev and tests, capped JSON bodies, cross-site guard, fail-open rate limiter with `RateLimit-*` headers, bearer guard for cron routes, `safeNext`.
- Data layer templates (harvest 2b-1): `Db`/`Repo` interface with MongoDB and Postgres (jsonb) adapters held to one contract, UUIDv7 ids, transaction retry, audit log, `getDb()`, and the `db-driver-isolation` architecture rule. The stack skill asks MongoDB or Postgres.
- Auth templates (harvest 2b-2) on better-auth: one permission statement with `user` and `admin` roles and a single `can()` check, sessions in the database with Redis as cache, `requireUser` / `requirePageUser`, scoped service keys (`dk_` prefix, never wider than their creator, audited), `action()` returning `ActionResult<T>`, and `defineRoute` (cross-site, actor, permission, rate limit, capped body, no-store). `BETTER_AUTH_SECRET` is a required env key; `Kv` gains `take` (GETDEL). `check` builds with `SKIP_ENV_VALIDATION=true`.
- Architecture rules: ESLint/Prettier config files, header-after-directive message, `@created` date format.
- Dependabot (bun + GitHub Actions, weekly) is part of every governed repo.
- Guardrails: import boundaries (ui, shared, areas, lib), one component per file, component file names, route files compose only, swallowed errors, no console, `"use server"` exports, cache scope, test mirror, env example, page metadata, loading skeletons, error boundary inventory, UI primitives. Allowlists need reasons and fail when stale.
- Strict Biome config (arrow components, Tailwind class order, a11y, noConsole), CI with `bun audit` and a 90% coverage floor on lib and utils, gitleaks and CodeQL workflows, every action pinned to a commit SHA.
- Structural route files: `loading.tsx`, `not-found.tsx`, `global-error.tsx`, `RouteSkeleton`.
- Rule precision: typed and generic helper components counted, wrapped server actions and local async re-exports allowed, typed and two-line catches caught, comments above a swallow no longer exempt it, default/relative skeleton imports accepted, openGraph titles ignored, tag names in strings ignored.

### Fixed

- The offline page takes its text colour from `PWA_APP.textColor`, so it stays readable on a light background.

- Unique indexes on D1 and Postgres keep `1`, `"1"` and `true` apart; an older untyped unique index is dropped and rebuilt.
- Disk storage (Coolify) keeps content types in `meta/` apart from bodies in `data/`, answers CONFLICT when a key is both a file and a folder, frees a folder name once its files are gone, and never follows symlinks inside `STORAGE_DIR`.
- On Cloudflare a Kv taken outside a request (cached auth, the rate limiter) reaches Workers KV inside one.
- A missing Workers AI binding answers 503; non-numeric Analytics Engine values are dropped from the charts.
- A metrics sink that keeps throwing is reported at warn, once a minute at most.
- `git@` remotes stay readable in scrubbed logs; every other address is still masked.
- THREAT-MODEL N4 matches `TRUST_REQUEST_ID`; Mongo test databases are named per test file.
