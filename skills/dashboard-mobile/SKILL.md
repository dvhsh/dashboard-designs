---
name: dashboard-mobile
description: Use when adding or reviewing how a dashboard-designs app works on a phone - navigation, a sheet or drawer, swipe actions, tap targets, viewport heights - or when running, reading or re-baselining its bench (mobile layout, accessibility, speed). Also when a page scrolls sideways on a phone, a button is too small to tap, a control appears only on hover, a layout jumps when the browser bar hides, axe reports a violation, or a change made pages slower. Stage 3 of the dashboard-designs flow. Triggers on "mobile", "phone", "responsive", "drawer", "sheet", "side panel", "bottom sheet", "hamburger", "nav menu", "sidebar", "swipe", "tap target", "touch", "100vh", "dvh", "bench", "axe", "accessibility audit", "Lighthouse", "LCP", "TTFB", "baseline", "regression".
---

# Dashboard mobile

Every page works at 393 px wide as well as at 1440. The shell gives phones a Menu drawer and wide screens a sidebar, both from `NAV`. Sheets are native modal dialogs. Nothing hides behind hover or swipe alone, every control on a touch screen is at least 44 px, and heights use `svh` for page frames and `dvh` for overlays. `bun run bench` drives real Chromium against a production build and fails on a broken phone layout, an accessibility violation, or a page that got slower than its baseline. `tests/architecture/rules/mobile.ts` fails what a static check can see. Never add an allowlist entry for a mobile rule.

| File | Use |
|---|---|
| `src/constants/mobile.ts` | `TAP_TARGET_PX` (44), `SHELL_WIDE_PX` (1024), sheet drag thresholds, `BENCH_SIZES`, `SPEED_RUNS` (5), `SPEED_REGRESSION` (15 % and 25 ms) |
| `src/components/shared/app-shell.tsx` | skip link, sidebar (≥ `lg`), header with Menu (below `lg`) |
| `src/components/shared/nav-list.tsx`, `nav-drawer.tsx` | the page list with `aria-current`; the phone drawer |
| `src/app/[locale]/(dashboard)/layout.tsx` | puts every dashboard page in the shell |
| `src/components/shared/motion/sheet.tsx`, `sheet-panel.tsx` | `Sheet` on `ui/dialog.tsx`; `settleSheet` |
| `src/components/shared/motion/swipe-row.tsx` | `SwipeRow` |
| `src/app/theme.css` | the touch rule: controls at least 44 px on a coarse pointer |
| `bench/` | `mobile/`, `a11y/`, `speed/` runners; `lib/` helpers (tested in `tests/bench/`) |

## 1. The shell

Pages in `src/app/[locale]/(dashboard)/` sit in `AppShell`. Each page renders its own `<main id="main" …>` with one `<h1>`: the skip link jumps there, and the bench times it.

- A page is in the menu when it is in `NAV` (`src/constants/nav.ts`); the palette reads the same list. The bench visits every `NAV` route except those in `BENCH_SKIP` (`bench/lib/routes.ts`), which need a signed-in user and a database.
- The current page, and pages below it (`/records/12`), are marked `aria-current="page"`.
- The drawer closes on any page change: a link, Back, the palette.
- **Footer at the bottom.** The account, settings and language block is the sidebar's `<footer>`, always at the bottom of the screen. The `aside` is `sticky top-0 h-svh flex-col`, the `nav` takes the free space (`min-h-8 flex-1 overflow-y-auto`) and scrolls when the list is long, and the footer is `shrink-0`. In the drawer the footer is `mt-auto`. A sidebar you write or port keeps all three parts: without `h-svh` the sidebar grows with the page and the footer scrolls away. `bench:mobile` checks both, on a short page and scrolled down a long one.
- **Tab bar.** Below `lg`, `TabBar` fixes the `NAV` items marked `tab: true` to the bottom (the first four count). It pads for the home indicator and sets `--bottom-bar-h`, so the page keeps room for it and focused items scroll clear. Mark the three or four places people go most; everything else stays in the drawer and ⌘K.
- **Layered drawer.** A `NAV` item with `children` lists them under it in the sidebar. In the phone drawer, it gets an open button that slides in a second layer (`MenuMorph`) with Back. Focus moves to Back on the way in and back to the open button on the way out.

## 2. Sheets

```tsx
<Sheet open={open} onClose={() => setOpen(false)} title="Filters" side="end">
  <FilterForm />
</Sheet>
```

- `side`: `start` for navigation, `end` (default) for filters and short edits beside the page, `bottom` for actions on a phone. A bottom sheet drags down to close past 96 px or a fast fling.
- Focus moves in; Escape, the backdrop, the Close button and a drag close it; focus returns to the opener.
- A sheet is for a task beside the page. Something that needs the whole screen is a page; a question is `DangerDialog`.
- Never build a drawer from a `div` with `position: fixed`: focus escapes it and Escape does nothing.

## 3. Swipe rows

`SwipeRow` reveals actions behind a row on a left drag; focusing an action opens it, so keyboards reach it.

- Every swipe action also has a visible path: a row menu, a selection toolbar (the overview's Archive), or a button on wide screens. Swipe is a shortcut, never the only way.
- Only on lists people work through on touch (inbox, activity). Not on tables.
- The destructive one is last and `tone: "danger"`, and goes through Undo (`dashboard-feedback`).

## 4. Touch rules

- **44 px targets.** On a coarse pointer `theme.css` gives buttons, inputs, selects and links outside running text a 44 px minimum (`--spacing-6`), and checkboxes and radios 24 px (WCAG 2.5.8). A minimum height needs a box: a link outside text gets `inline-flex` or `block`, or it stays small and the bench fails it. Do not undo the rule with `min-h-*`; pad the control instead.
- **`svh` or `dvh`, never `vh`.** `100vh`, `h-screen`, `min-h-screen` and `max-h-screen` fail `viewport-units`: on phones they are taller than the visible area when the browser bar shows. Page frames use `svh` (`min-h-svh`), which stays put as the bar moves. Scroll boxes inside a page use `svh` too (`max-h-svh`). Sheets, drawers and the palette list, pinned to the visible area, use `dvh` (`h-dvh`, `max-h-dvh`). See `dashboard-polish` item 15.
- **No hover-only controls.** `opacity-0 group-hover:opacity-100` fails `hover-only` unless the same line reveals on focus (`group-focus-within:opacity-100` or `focus-visible:opacity-100`). On touch, show the control always.
- **No sideways scroll.** Wide content scrolls inside its own box (`overflow-x-auto`), and tables stack on phones (`DataTable`).

## 5. The bench

Install once per machine: `bun add -d playwright axe-core` (in the stack) and `bunx playwright install chromium`.

```bash
bun run bench           # mobile, a11y and speed --compare; exits 1 on any failure, and until a baseline exists
bun run bench:mobile    # each route at phone 393x852, tablet 768x1024, desktop 1440x900
bun run bench:a11y      # axe WCAG 2.0/2.1/2.2 A + AA, phone and desktop, reduced motion on and off
bun run bench:speed     # timings to bench/results/speed-latest.json
bun run bench:compare   # speed against bench/speed/baseline.json
```

Each runner builds when `.next/BUILD_ID` is missing; pass `--build` after a change, or they bench the old build. They start `next start` on a free port with placeholder env (never secrets) and a placeholder session cookie that gets past the sign-in redirect. A page that verifies the session (`requirePageUser`) needs a seeded session in `bench/lib/app.ts` `benchCookies`.

- **mobile** fails on sideways scroll, an element past the screen edge outside a scroll box, a tap target under 44 px on phone or tablet, a Menu that does not open or close with Escape, a non-200 page, or a timeout. Screenshots land in `bench/mobile/shots/<size>/` (git-ignored); look at the phone ones after a layout change.
- **a11y** fails on any axe violation and on a page without exactly one `h1` or with a skipped heading level (headings and `role="heading"` a screen reader hears). Fix the page; there is no allowlist.
- **speed** takes the median of 5 runs per route: cold and warm TTFB and LCP, and click-to-content (a sidebar click until `main` on the new route stops changing for 150 ms; a route the sidebar does not link is not timed). `--compare` fails when a median is worse by more than 15 % **and** 25 ms, or when a route or metric in the baseline was not measured.

### The baseline

The template ships without one. Timings belong to one machine, so capture on the machine that compares:

```bash
bun run bench:speed --build --capture  # writes bench/speed/baseline.json
git add bench/speed/baseline.json && git commit -m "bench: speed baseline (why)"
```

Re-capture only on purpose, alone in a commit whose message says why (new page, a deliberate trade, new machine). Never re-capture to make a red compare green.

### In CI (optional)

```yaml
- run: bunx playwright install --with-deps chromium && bun run bench:mobile --build && bun run bench:a11y
```

Speed compares only against a baseline from the same runner type; leave it out of CI unless the baseline was captured there.

## Check a page

```bash
bun run test tests/architecture
bun run bench:mobile --build && bun run bench:a11y
```

Then open it on a real phone: the Menu opens and closes, nothing scrolls sideways, every control is easy to tap, and the layout holds when the browser bar hides.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
