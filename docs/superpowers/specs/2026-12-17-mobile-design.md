# Mobile: app shell, sheets, swipe rows, bench gate

Approved by David 2026-12-17 ("approved, just get to building"). Approach A picked by David ("A, go ahead"). The bench is a gate like cps ("gate like cps"); Playwright and axe-core approved as dev dependencies ("playwright and axe are fine"). Fourth skill of `2026-12-17-skills-roadmap.md`.

## Intent

A generated dashboard works on a phone as well as on a desktop, and a change that breaks the phone layout, accessibility or speed fails a command before it ships. Today the template has no visible navigation (`NAV` feeds only the command palette), so a phone user cannot move between pages. Modelled on `cps-sh/dash` (`bench/mobile`, `bench/a11y`, `bench/speed`, `ui/sheet.tsx`), moved onto our native `Dialog`, motion tokens and arrow functions.

## Goals

- `skills/dashboard-mobile/SKILL.md`: the shell, when to use a sheet, swipe-row rules, touch rules, and how to run and read the bench and when to re-capture a baseline.
- Template code: an app shell with sidebar (desktop) and nav drawer (phone), a `Sheet` on `ui/dialog.tsx`.
- `bench/` in every generated app: `bench:mobile`, `bench:a11y`, `bench:speed` (with `--compare`), each exiting 1 on failure.
- Architecture checks in `tests/architecture/rules/mobile.ts`.

## Non-goals

- PWA install and offline (service worker already exists; haruhime covered it elsewhere).
- Render counting (cps `perf`, bippy): another dependency, little value for a template.
- Visual screenshot diffing (screenshots are written for humans, never compared).
- Running the bench in the plugin's own CI or on Cloudflare previews.
- Bottom tab bar.

## Anti-goals

- A page that scrolls sideways at 393 px, or content cut off past the screen edge.
- An action reachable only by swipe or only by hover.
- Tap targets under 44 px on touch.
- `100vh` layouts that jump under mobile browser bars.
- A bench that passes on noise or fails on noise (single-sample timing, no floor).
- A baseline that moves without a commit saying why.
- A sheet that traps the user: no Escape, no close button, focus lost on close.

## Approaches

- **Port the cps bench into the template; sheet on native `Dialog` (picked).** Plain Playwright scripts with medians and thresholds, axe-core injected per page, in-memory sample pages so no fixture backend.
- `@playwright/test` with one project per viewport. Rejected: no medians or percentage gates for speed, a second test runner beside Vitest, screenshot comparison flaky across machines.
- Lighthouse CI. Rejected: heavy, owns its own page loads (no interactions), cps dropped it.

## Design

| Part | File | Behaviour |
|---|---|---|
| Limits | `src/constants/mobile.ts` | `TAP_TARGET_PX = 44`, `BENCH_SIZES` (phone 393×852 dpr 2 touch, tablet 768×1024 touch, desktop 1440×900), `SPEED_RUNS = 5`, `SPEED_REGRESSION = { ratio: 0.15, floorMs: 25 }`, `SHEET_DISMISS_OFFSET` and `SHEET_DISMISS_VELOCITY` (drag-to-close thresholds). |
| Sheet | `src/components/ui/sheet.tsx` + motion part in `shared/motion/` | `Sheet { open, onClose, title, side: "start"\|"end"\|"bottom", children }` on `Dialog` (focus, Escape, backdrop, return focus already there). Slides in from its side with motion tokens; reduced motion fades. `side="bottom"` can be dragged down to close past offset or fling velocity (pure `settleSheet(offset, velocity)` like `settle`). Close button always present. Height uses `dvh`. |
| Shell | `src/components/shared/app-shell.tsx` (+ `nav-list.tsx`, `nav-drawer.tsx`) | Wraps `(dashboard)` pages via `src/app/(dashboard)/layout.tsx`. Desktop (≥ 1024 px): sidebar with `NAV`. Below: header with a Menu button opening a `start` sheet with the same list. Current page marked `aria-current="page"`. Navigating closes the drawer. Skip link to `<main>`. `NAV` comment updated: palette and shell. |
| Swipe rows | existing `motion/swipe-row.tsx` | Unchanged API. SKILL.md: every swipe action also exists as a visible control on wide screens or in a row menu; swipe only on touch lists. |
| Bench app | `bench/app.ts` | Builds once (`next build`) if `.next` is missing or `--build`, then `next start` on a free port with the dummy env, waits for 200, returns `{ url, stop }`. Routes come from `NAV` (one source). |
| Mobile | `bench/mobile/run.ts` | Port of cps: each route × `BENCH_SIZES`; fails on document sideways scroll, a visible element past the viewport outside a clipping or scrolling ancestor, a tap target under `TAP_TARGET_PX` on touch sizes, timeout, error page. Full-page shots to `bench/mobile/shots/<size>/` (gitignored). Also opens the nav drawer at phone size and checks it is visible and closes with Escape. |
| A11y | `bench/a11y/run.ts` | axe-core WCAG 2.0/2.1/2.2 A+AA on each route at phone and desktop, normal and `prefers-reduced-motion: reduce`; one `<h1>`, no skipped heading levels. Any violation fails. No allowlist file. |
| Speed | `bench/speed/run.ts` | Per route: cold and warm TTFB and LCP, and click-to-content (nav link click until `main` stops changing for 150 ms), medians of `SPEED_RUNS`. Writes `bench/results/speed-latest.json` (gitignored). `--compare` exits 1 when a median is worse than `bench/speed/baseline.json` by more than both `ratio` and `floorMs`; a baseline route missing from the run fails. `--capture` writes the baseline. |
| Pure parts | `bench/lib/*.ts` | `median`, `compareSpeed(latest, baseline, rule) => Regression[]`, `overflowFindings` input shaping, route list from `NAV`: unit-tested under `tests/bench/`. |
| Scripts | `package.json` template | `bench:mobile`, `bench:a11y`, `bench:speed`, `bench:compare` (= speed `--compare`), `bench` (all three gates). Dev deps `playwright`, `axe-core`. Chromium installed by `bunx playwright install chromium`, documented. |

## Checks

- `checkViewportUnits`: `100vh`, `h-screen`, `min-h-screen` fail; use `dvh` (`h-dvh`, `min-h-dvh`).
- `checkHoverOnly`: an element with `opacity-0 group-hover:opacity-100` (or `invisible group-hover:visible`) without a matching `focus`/`focus-within` variant fails.
- Unit tests: `settleSheet`, `compareSpeed` (ratio and floor both needed, missing route fails, improvement passes), `median`, NAV route list, shell drawer closes on navigation and returns focus, `Sheet` close button and Escape.

## Constraints

- Arrow functions, file headers, JSDoc, tests in `tests/` mirroring `src/` (bench tests under `tests/bench/`), no tests for markup or styling alone.
- New dev deps only `playwright` and `axe-core`.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, build; the bench runs green on e2e-pg (and on d1 under `next start`, since sample pages use no DB).
- No Cloudflare deploys. The bench never needs real secrets: dummy env inline.
- Baseline committed only on purpose, in a commit that says why; the template ships without one and `--compare` with no baseline prints how to capture it and exits 1.

## Settled after the builder check (Claude's calls)

- **How it gates:** like cps, by command. `bun run bench` (or each `bench:*`) exits 1 on failure and is run before merging; it is not part of `check` and no CI workflow is templated, so apps that never run it never pay the Chromium install. SKILL.md shows the one-line CI step for those who want it.
- **Baseline:** the template ships none. Verification captures one on e2e-pg locally to prove `--compare` passes and fails correctly, then discards it; the plugin commits no machine-specific timings.
- **Cloudflare flavors:** the bench runs `next build` + `next start` on every flavor (sample pages touch no DB or bindings). Verified on pg and d1; no per-flavor branches in `bench/app.ts`.
- **`<main>`:** pages keep their own `<main>` (existing skills teach it). The shell renders no `<main>`; its skip link targets `#main`, and every page's `<main>` gets `id="main"` (the feedback toaster's `<main>` fallback is unchanged).
- **Swipe-only actions:** no static check (a sound heuristic is not possible across files); SKILL.md states the rule and the overview sample shows it (Archive also reachable without swiping).

## Left to the builder

Exact sidebar width and look (tokens, `dashboard-design`), drawer animation details, check regexes, Playwright wait strategy, port selection.

## Verification

Plugin check; the four generated apps: typecheck, lint, tests, `next build` (pg) and OpenNext build (d1); `bun run bench` green on e2e-pg with a freshly captured baseline. One review at the end.

## Review (2026-12-17)

Built as planned, with these changes: `Sheet` and its `SheetPanel` live in `src/components/shared/motion/` (`ui/` may not import `Press` or motion), and `Dialog` gained `className` and `wrap` so the panel wraps title and body; a sheet closes without an exit animation (the native dialog closes at once). The bench passes a placeholder session cookie past the sign-in redirect and placeholder `REDIS_URL`/`APP_URL` to `next start`; pages that verify the session need a seeded one. It prints through `bench/lib/say.ts`, so `noConsole` stays on. The first bench runs found real template faults, fixed in the template: tap targets under 44 px on touch (a coarse-pointer rule in `theme.css`; the overview "Home" link went, the shell replaces it) and a stat chip failing contrast (now `text-secondary-fg`). `axe-core` joined `references/dependencies.md`. Overview Archive already had a non-swipe path.

Fixed after review, each with a test that failed first: stopping the bench kills the whole process group, so no `next-server` outlives a run; click-to-content counts only changes inside `main` after the URL reaches the route, and never reports zero or NaN; the bench and `theme.css` share one tap rule (44 px, checkboxes and radios 24 px, links inside text exempt); a route the sidebar does not link is not timed, and a metric the baseline has but the run lacks fails; the heading check counts `role="heading"` and skips `aria-hidden`; a dialog whose opener is hidden on close (the phone Menu after the screen widens) hands focus to `<main>`. The bottom sheet drags only from its handle so its content scrolls, sheets use logical (RTL-aware) edges, the no-baseline hint includes `--build`, and SKILL.md says `bun run bench` fails until a baseline is captured.

No deferred minors.
