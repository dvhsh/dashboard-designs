# Transitions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `dashboard-motion` gains every transition from David's four lists: a strict tier in `shared/motion/` and a fenced expressive tier in `shared/motion/expressive/`, shown on a flagged `/motion` gallery.

**Architecture:** New tokens go in `src/constants/motion.ts` and `theme.css`. Strict components follow the existing rules. Expressive components get their own `EXPRESSIVE` tokens, and a `motion-expressive` arch rule keeps them out of data, form and table files. The gallery is a template route that answers `notFound()` unless `MOTION_GALLERY=1`. The bench sets the flag.

**Tech Stack:** Next 16.5, React 19, `motion` (`motion/react`), Tailwind 4, Vitest + Testing Library, Playwright + axe bench.

**Spec:** `docs/superpowers/specs/2026-12-17-transitions-design.md`

## Global Constraints

- Every path below is relative to `templates/stack/` unless it starts with `tests/rules`, `skills/` or `docs/`, which are plugin-root paths.
- House rules:
  - Arrow functions only, file headers, JSDoc on every export.
  - Tests mirror `src/`. Test behaviour (callbacks, timing, keyboard, reduced-motion branches), not markup.
- Only `src/components/shared/motion/` imports `motion`. No new dependency.
- Every timing comes from `src/constants/motion.ts`. CSS uses `--duration-*` and `--ease-*` from `theme.css`, and a test keeps the two equal.
- Strict tier:
  - Critically damped springs, no bounce.
  - Durations from 120 to 310 ms.
  - Transform and opacity only, plus SVG `pathLength` and `clip-path` where named.
- Expressive tier:
  - `EXPRESSIVE` tokens: duration up to 0.6 s, spring damping ratio about 0.5.
  - Reduced motion shows the end state.
  - Still interruptible.
- Spec values:
  - `POPOVER_SCALE = 0.95`.
  - `exitDuration(d) = d * 0.62` (rounded to ms).
  - `EASE_IN_OUT` only for elements that travel while visible.
  - Dropdowns: `DURATION.base` in, the shorter exit out.
  - No 250 ms token.
- Text effects (`TextDecode`, `Odometer`, `ShimmerText`, `TextSwap`) expose only the final text to assistive tech: `aria-label` or a visually hidden copy, with the animated glyphs `aria-hidden`.
- Hover effects (`AvatarGroup`, `CardStack`, `ToastStack`, `LearnMoreHover`, `Tilt`) also open on `:focus-visible` or focus-within. On touch they never hide content behind a hover.
- No layout shift from swaps: width changes go through `layout`, and digits use `tabular-nums`.

## Review Focus

1. Screen readers hear scrambled or partial text. `TextDecode`, `Odometer` and `TextSwap` must expose only the final text. Tests in Tasks 5 and 7.
2. Reduced motion still travels. Every new component needs a test with reduced motion on that checks the end state renders at once and no transform runs. Tests in Tasks 3 to 7.
3. Rapid repeat input during an animation (double-clicking `ProgressButton` or `LikeButton`, toggling `SearchExpand` mid-open) must retarget and must not fire the action twice. Tests in Tasks 4 and 7.
4. Hover-only content on touch or keyboard: `AvatarGroup` names and the `ToastStack` expand must be reachable by focus. Tests in Task 6.
5. The gallery is reachable in production without the flag: `/motion` must answer 404 when `MOTION_GALLERY` is unset. Test in Task 8.

---

### Task 1: Tokens

**Files:**
- Modify: `src/constants/motion.ts`, `src/app/theme.css`
- Test: `tests/constants/motion.test.ts` (extend the existing CSS-equality test)

**Interfaces:**
- Produces:
  - `EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1]`.
  - `POPOVER_SCALE = 0.95`.
  - `EXIT_RATIO = 0.62`.
  - `exitDuration(seconds: number): number`.
  - `EXPRESSIVE = { duration: 0.6, spring: { type: "spring", stiffness: 260, damping: 16, mass: 1 }, overshoot: 1.2 } as const`.
  - CSS: `--ease-in-out`, plus a `ease-in-out-token` utility under a name the motion-values rule allows. The rule bans the bare Tailwind `ease-in-out`.
- Produces:
  - `TILT_MAX_DEG = 8`.
  - `DECODE_STEP_MS = 30`.
  - `CHECK_DRAW = DURATION.base`.
  - `ODOMETER_SPRING = SPRING_LAYOUT`.

- [ ] Failing tests:
  - `exitDuration(DURATION.base)` is `0.118`.
  - `exitDuration(DURATION.slow)` is `0.192`.
  - `--ease-in-out` in `theme.css` equals `EASE_IN_OUT`.
  - The `EXPRESSIVE.spring` damping ratio, `damping / (2*sqrt(stiffness*mass))`, falls between 0.4 and 0.6.
- [ ] Implement. Run `bun run test tests/constants`. Expected: PASS. Commit.

### Task 2: Expressive folder and the fence rule

**Files:**
- Move to `src/components/shared/motion/expressive/`:
  - `magnetic.tsx`, `spotlight.tsx`, `overscroll.tsx`, `use-particles.tsx`.
  - Their tests move to `tests/components/shared/motion/expressive/`.
  - Update every import.
- Create: `tests/architecture/rules/motion-expressive.ts`. Register it where `motion.ts` is registered.
- Test: plugin `tests/rules/motion-expressive.test.ts`, with fixtures like `tests/rules/motion.test.ts`.

**Interfaces:**
- Produces `checkExpressiveFence(root: string): Violation[]`. It checks each file on its own:
  - It fails a file that imports `@/components/shared/motion/expressive/*` when either condition holds:
    - The path is under `src/components/data-views/`, `src/components/charts/` or `src/components/records/`.
    - The file imports `@/components/ui/table`, `@/components/ui/input`, `@/components/ui/select` or `@/components/ui/checkbox`, or its JSX has `<form` or `<table`.
  - It fails a `page.tsx` that imports more than one distinct expressive component.

- [ ] Failing fixture tests:
  - An expressive import in `components/data-views/x.tsx` fails.
  - One in a file rendering `<table>` fails.
  - One next to an `@/components/ui/input` import fails.
  - A page importing `LikeButton` and `Confetti` fails.
  - A page importing one passes.
  - A file under `components/overview/` with no table or form passes.
- [ ] Implement, then move the files.
- [ ] Run `bun run test tests/rules` (plugin) and the app's `tests/architecture tests/components`. Expected: PASS. Commit.

### Task 3: Menus, popovers, search

**Files:**
- Create in `src/components/shared/motion/`: `popover-motion.tsx`, `menu-morph.tsx`, `search-expand.tsx`.
- Test: the mirrored files in `tests/components/shared/motion/`.

**Interfaces:**
- `PopoverMotion({ open, side, children }: { open: boolean; side: "top" | "bottom" | "left" | "right"; children: ReactNode })`.
  - `transform-origin` sits on the trigger edge for `side`.
  - Enter: scale `POPOVER_SCALE` to 1 plus fade over `DURATION.base`.
  - Exit: `exitDuration(DURATION.base)`.
- `MenuMorph({ panel, panels }: { panel: string; panels: Record<string, ReactNode> })`.
  - One surface. Its size animates via `layout` when `panel` changes.
  - Content cross-fades, with direction by panel order (rule 7).
- `SearchExpand({ label, value, onChange, onClose? })`.
  - An icon button opens the field and focuses the input.
  - Escape, or a blur while empty, closes it and returns focus to the button.

- [ ] Failing tests:
  - `PopoverMotion` with `side="top"` has origin `bottom`.
  - Under reduced motion it renders with no scale transform.
  - `SearchExpand` click focuses the input. Escape calls `onClose` and returns focus.
  - A second click during the open animation leaves it open, not toggled twice (Focus 3).
  - `MenuMorph` changing `panel` renders the new panel with an `aria-live`-free swap, and the old panel is removed after the exit.
- [ ] Implement. Run the touched tests. Expected: PASS. Commit.

### Task 4: Buttons, checks, toggles

**Files:**
- Create in `src/components/shared/motion/`: `progress-button.tsx`, `text-swap.tsx`, `check-draw.tsx`, `toggle-squash.tsx`.
- Modify:
  - `field-feedback.tsx`: the saved tick uses `CheckDraw`.
  - `src/components/ui/checkbox.tsx`: the check uses `CheckDraw`.
- Test: mirrored.

**Interfaces:**
- `ProgressButton({ onRun, label, doneLabel }: { onRun: () => Promise<void>; label: string; doneLabel: string })`.
  - States: `idle`, `running` (the bar fills via `scaleX`), `done` (`CheckDraw` + `doneLabel` for 1.5 s), then back to `idle`.
  - Clicks while `running` or `done` are ignored.
  - A rejection goes back to `idle`, and the error propagates.
- `TextSwap({ text }: { text: string })`.
  - The old text exits up and the new text enters from below. Width animates via `layout`.
  - `aria-live="polite"` on a hidden copy holding `text` only.
- `CheckDraw({ drawn, size? }: { drawn: boolean; size?: number })`. SVG path, `pathLength` 0 to 1 over `CHECK_DRAW`.
- `ToggleSquash({ checked, onCheckedChange, label })`.
  - `role="switch"`.
  - The thumb stretches `scaleX` up to 1.15 while it travels, using `SPRING_SNAPPY`.

- [ ] Failing tests:
  - A double click on `ProgressButton` calls `onRun` once (Focus 3).
  - A rejecting `onRun` returns to `idle`.
  - `done` reverts after 1.5 s (fake timers).
  - `TextSwap` changing `text` puts only the new text in the live region (Focus 1).
  - `ToggleSquash`: Space toggles it, and `aria-checked` follows.
  - Under reduced motion `CheckDraw` renders with `pathLength` 1 at once (Focus 2).
- [ ] Implement. Run the touched tests and `tests/components/ui`. Expected: PASS. Commit.

### Task 5: Numbers and text

**Files:**
- Create in `src/components/shared/motion/`: `odometer.tsx`, `number-pop.tsx`, `shimmer-text.tsx`, `text-reveal.tsx`, `input-clear.tsx`, `learn-more-hover.tsx`.
- Test: mirrored.

**Interfaces:**
- `Odometer({ value, format? }: { value: number; format?: Intl.NumberFormat })`.
  - Each digit is a column that rolls with `ODOMETER_SPRING`. `tabular-nums`.
  - `aria-label` holds the formatted value, and the columns are `aria-hidden`.
- `NumberPop({ value, format? })`. On change, scale 0.9 to 1 plus fade over `DURATION.fast`.
- `ShimmerText({ children })`. A CSS gradient sweep on `background-position` over `--duration-3 * 4`, infinite. It is static under reduced motion.
- `TextReveal({ text })`. Splits into words and reuses `Stagger`. The whole string goes in `aria-label`.
- `InputClear({ value, onClear, label })`.
  - The clear button fades the old value out with a blur and a slight scale, then calls `onClear`.
  - The value is cleared at once in state. The dissolve is a visual overlay copy.
- `LearnMoreHover({ href, children })`. A link whose arrow nudges `x` by `RISE_OFFSET` and whose underline grows `scaleX` on hover and `focus-visible`.

- [ ] Failing tests:
  - `Odometer`: the accessible name equals the formatted value, also during a change (Focus 1).
  - `InputClear`: `onClear` is called synchronously and the input is empty at once.
  - Under reduced motion, `ShimmerText` has no animation class and `Odometer` shows the final digits with no transform (Focus 2).
- [ ] Implement. Run the touched tests. Expected: PASS. Commit.

### Task 6: Upgrades to existing patterns

**Files:**
- Modify: `sortable-list.tsx` (DragLift), `theme-switch.tsx` (wipe), `toaster.tsx` and `toast-item.tsx` (stack).
- Create: `avatar-group.tsx`.
- Test: extend the existing tests and add `avatar-group.test.tsx`.

**Interfaces:**
- `SortableList`: the dragged item gets scale 1.03, the elevation 3 shadow and `zIndex` while it is dragged.
- `ThemeSwitch`:
  - When `document.startViewTransition` exists, it records the click point (keyboard: the button centre) and animates `clip-path: circle()` from 0 to the farthest corner, using `DURATION.slow` with `EASE_OUT`, on `::view-transition-new(root)`.
  - Otherwise it falls back to the current fade.
- `Toaster`:
  - Toasts stack: each one behind is offset by `RISE_OFFSET` with scale minus 0.05, at most 3 visible.
  - Hover or focus-within expands the full list.
  - Timers pause while it is expanded.
- `AvatarGroup({ people }: { people: { name: string; src?: string }[] })`.
  - The avatars overlap. Hover or focus-within fans them out by `layout`.
  - Every avatar has its name as an accessible name, and a tooltip on focus.

- [ ] Failing tests:
  - `ThemeSwitch` with no `startViewTransition` still changes the theme.
  - With a stub, the click point is passed via CSS variables `--wipe-x` and `--wipe-y`.
  - `Toaster`: focus inside expands it and pauses the timers (fake timers). Focus 4.
  - `AvatarGroup`: each name is reachable by role and name without hover (Focus 4).
  - `SortableList` keyboard reorder (Alt+Arrow) still works.
- [ ] Implement. Run the touched tests. Expected: PASS. Commit.

### Task 7: Expressive components

**Files:**
- Create in `src/components/shared/motion/expressive/`:
  - `like-button.tsx`, `gooey-plus.tsx`, `text-decode.tsx`, `confetti.tsx`.
  - `tilt.tsx`, `card-stack.tsx`, `carousel-depth.tsx`, `organic-shimmer.tsx`.
- Test: mirrored under `tests/components/shared/motion/expressive/`.

**Interfaces:**
- `LikeButton({ liked, onLikedChange, label })`.
  - `aria-pressed`.
  - The fill rises via `clip-path`, then the heart scales to `EXPRESSIVE.overshoot` with `EXPRESSIVE.spring` (squash and stretch, follow-through).
  - Each click toggles exactly once.
- `GooeyPlus({ actions }: { actions: { label: string; onSelect: () => void }[] })`.
  - The plus rotates 45 degrees, and the actions split out along an arc through an SVG goo filter.
  - It is a menu button with `aria-expanded`. Arrow keys move between actions and Escape closes.
- `TextDecode({ text })`.
  - Characters cycle through random glyphs every `DECODE_STEP_MS`, then settle left to right.
  - `aria-label={text}`, glyphs `aria-hidden`.
  - Reduced motion shows `text` at once.
- `Confetti`. A `useConfetti()` hook returning `burst(origin?: { x: number; y: number })`, built on `useParticles`.
- `Tilt({ children, mode? }: { mode?: "pointer" | "velocity" })`.
  - `rotateX` and `rotateY` up to `TILT_MAX_DEG` from the pointer, or from drag velocity.
  - Fine pointers only. Reduced motion: none.
- `CardStack({ cards })`. The cards fan apart on hover or focus-within, with anticipation (a slight dip before the spread).
- `CarouselDepth({ items, index, onIndexChange })`.
  - The neighbours scale to 0.85 and dim, and the active item moves along an arc.
  - Arrow keys change `index`.
- `OrganicShimmer({ children })`. A blurred, slowly moving radial gradient behind the children. Off under reduced motion.

- [ ] Failing tests:
  - A double click on `LikeButton` leaves `liked` back where it started, with exactly 2 calls (Focus 3).
  - `TextDecode`: the accessible name is `text` at every tick (Focus 1). Under reduced motion the visible text equals `text` at once.
  - `GooeyPlus`: Enter opens, ArrowDown moves focus, Escape closes and focus returns to the plus.
  - `CarouselDepth`: ArrowRight calls `onIndexChange(index+1)` and is clamped at the end.
  - `Tilt` under reduced motion or a coarse pointer applies no rotate.
- [ ] Implement. Run `bun run test tests/components/shared/motion`. Expected: PASS. Commit.

### Task 8: Gallery

**Files:**
- Create: `src/app/(dashboard)/motion/page.tsx` and `src/components/motion-gallery/*.tsx`. These are demo sections, each a client island. Expressive demos sit one per section file, so the page itself imports none.
- Modify:
  - `src/lib/env.ts`: add `MOTION_GALLERY` (optional `"1"`).
  - `bench/lib/app.ts`: placeholder env sets `MOTION_GALLERY=1`.
  - `bench/lib/routes.ts`: `benchRoutes()` adds `/motion`.
  - Any `pages.ts` or `routes` arch rule fixture that lists routes.
- Test:
  - `tests/app/motion-gallery.test.ts`: every `.tsx` in `src/components/shared/motion/` and `expressive/`, except hooks and `motion-provider`, is named in `GALLERY_ENTRIES`.
  - `tests/app/motion-page.test.ts`.

**Interfaces:**
- `GALLERY_ENTRIES: { name: string; tier: "strict" | "expressive"; file: string }[]` in `src/components/motion-gallery/entries.ts`.
- The page calls `notFound()` unless `env.MOTION_GALLERY === "1"`. It is not in `NAV`.

- [ ] Failing tests:
  - With the flag unset, the page throws `notFound` (Focus 5).
  - With it set, it renders.
  - A motion file missing from `GALLERY_ENTRIES` fails the coverage test.
- [ ] Implement. Run the touched tests and `tests/architecture`. Expected: PASS. Commit.

### Task 9: Adoption and docs

**Files:**
- Modify the settings save buttons in `src/components/settings/*`:
  - Use `TextSwap` for the "Save" to "Saving" to "Saved" label.
  - Wrap them in `ProgressButton` only where the action is a single awaitable call.
- The app has no dropdown or menu component today, so `PopoverMotion` is wired into the gallery only. Ledger that as a ruling.
- Docs:
  - `skills/dashboard-motion/SKILL.md`:
    - The tokens table gains the new tokens.
    - Two pattern tables, strict and expressive, with "when / never" for each entry.
    - New rules: exits shorter, popovers at 0.95, ease-in-out only for travel, and the expressive fence.
    - The description triggers gain the new names: odometer, confetti, like button, text decode, tilt, shimmer, popover, dropdown, search expand and the rest.
  - README and CHANGELOG.
  - `references/folder-map.md` gains `expressive/` and `motion-gallery/`.

- [ ] Run the app's `tests/components tests/architecture` and the plugin's `bun run check`. Expected: PASS. Commit.

### Task 10: Gates

- [ ] e2e-pg, e2e-mongo, e2e-pgcf and e2e-d1 green.
- [ ] pg build and d1 OpenNext build.
- [ ] Bench a11y and mobile, including `/motion`.
- [ ] Plugin `bun run check`.
- [ ] Ledger the results.
