# Motion Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `dashboard-motion`: φ motion tokens, a single motion provider, 24 pattern components, architecture checks and a skill doc in the stack template.

**Architecture:** Tokens live in `templates/stack/src/app/theme.css` (CSS) and `templates/stack/src/constants/motion.ts` (TS), held equal by a test. `motion/react` is imported only under `src/components/shared/motion/`; every pattern component lives there and takes timing from the constants. New checks go in `templates/stack/tests/architecture/rules/motion.ts`, registered in `architecture.test.ts`, tested from `tests/rules/motion.test.ts`.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, `motion` (`motion/react`), Vitest (jsdom project for `tests/components/**/*.test.tsx`).

**Spec:** `docs/superpowers/specs/2026-12-17-motion-rules-design.md`

## Global Constraints

- Durations 120, 190, 310 ms; ease `cubic-bezier(0.22, 1, 0.36, 1)`; `SPRING_SNAPPY` {stiffness 500, damping 45, mass 1}; `SPRING_LAYOUT` {stiffness 300, damping 35, mass 1}; `PRESS_SCALE` 0.97; `STAGGER_STEP` 0.04 s, `STAGGER_MAX_STEPS` 6; `RISE_OFFSET` 8; `HOLD_TO_CONFIRM_MS` 1000; `LAYOUT_ROW_LIMIT` 100.
- No bounce. Animate transform and opacity only; layout via `layout`.
- `motion/react` only under `src/components/shared/motion/`; `framer-motion` nowhere.
- One `prefers-reduced-motion` block, in `theme.css`; button spinners keep spinning.
- Arrow functions only; every file has the standard header and JSDoc; named exports.
- Only new runtime dep: `motion`. No testing-library: component tests use `tests/_helpers/render.tsx` (react-dom/client + `act`).
- No tests for markup or styling alone: component tests assert behaviour (callbacks, state, timing).
- Every class and value still passes the design checks (spacing, radius, colour tokens).

## Review Focus

- Reduced motion on: decorative components (spotlight, magnetic, particles, overscroll) render static and attach no pointer listeners. Test in Task 6.
- Hold-to-confirm released at 999 ms, or pointer leaves: does not fire. Test in Task 5.
- Undo after the removal timeout has committed: no resurrection, `onCommit` called once. Test in Task 4.
- List of 101 rows: no per-row `layout`. Test in Task 4.
- Rapid tab switching (A→B→A within one duration): indicator ends under A (interruptible). Test in Task 3.

---

### Task 1: Tokens, provider, reduced motion

**Files:**
- Modify: `templates/stack/src/app/theme.css`, `templates/stack/src/app/layout.tsx` (wrap in `MotionProvider`), `skills/dashboard-stack/SKILL.md` (add `motion@latest` to `bun add`)
- Create: `templates/stack/src/constants/motion.ts`, `templates/stack/src/components/shared/motion/motion-provider.tsx`, `templates/stack/tests/_helpers/render.tsx`
- Test: `templates/stack/tests/constants/motion.test.ts`

**Interfaces:**
- Produces: `DURATION = { fast: 0.12, base: 0.19, slow: 0.31 }` (seconds); `EASE_OUT: [0.22, 1, 0.36, 1]`; `SPRING_SNAPPY`, `SPRING_LAYOUT`, `PRESS_SCALE`, `STAGGER_STEP`, `STAGGER_MAX_STEPS`, `RISE_OFFSET`, `HOLD_TO_CONFIRM_MS`, `LAYOUT_ROW_LIMIT`; `stagger(index: number): number` (delay seconds, capped at `STAGGER_MAX_STEPS`); `MotionProvider({children})` = `MotionConfig reducedMotion="user" transition={{duration: DURATION.base, ease: EASE_OUT}}`; `render(ui): {container, unmount}` and `act` re-export.
- CSS: `--duration-1/2/3` (120ms/190ms/310ms), `--ease-*: initial; --ease-out`; utilities `duration-1/2/3`; one `@media (prefers-reduced-motion: reduce)` setting `transition-duration` and `animation-duration` to `0.01ms !important` on `*:not(.animate-spin)` and pseudo-elements; the shimmer's nested media block removed.

- [ ] Step 1: tests `css tokens equal ts tokens` (parse `--duration-N` and `--ease-out` from theme.css, compare to `DURATION`×1000 and `EASE_OUT`), `springs do not bounce` (damping / (2√(stiffness·mass)) ≥ 1 for both), `stagger caps` (`stagger(0)===0`, `stagger(100)===stagger(6)`), `one reduced-motion block that spares animate-spin`.
- [ ] Step 2: `bash $S/t.sh "" "tests/constants/motion.test.ts" e2e-pg:postgres:coolify` → FAIL (module missing).
- [ ] Step 3: implement files above.
- [ ] Step 4: same command → PASS.
- [ ] Step 5: commit `feat(motion): tokens, provider and one reduced-motion rule`.

### Task 2: Architecture checks

**Files:**
- Create: `templates/stack/tests/architecture/rules/motion.ts`
- Modify: `templates/stack/tests/architecture/architecture.test.ts`
- Test: `tests/rules/motion.test.ts`

**Interfaces:**
- Consumes: `literals`/`classes`/`strings` helpers: export them from `rules/design.ts` (no copy).
- Produces: `checkMotionValues(root)` rule `motion-values`: arbitrary `duration-[`, `delay-[`, `ease-[`, `animate-[` (and `(`); numeric `duration-\d+`, `delay-\d+`; `transition-all`; a numeric literal after `duration:`, `delay:`, `stiffness:`, `damping:`, `bounce:` or `mass:` in `src/**/*.tsx?` outside `src/constants/motion.ts`. `checkMotionImports(root)` rule `motion-imports`: `motion/react` or `motion` imported outside `src/components/shared/motion/`; `framer-motion` anywhere. `checkReducedMotion(root)` rule `reduced-motion`: count of `prefers-reduced-motion` across `src/**/*.css` must be exactly 1, in `theme.css`.

- [ ] Step 1: tests `motion tokens pass` (`duration-2 ease-out transition-transform`, `transition={{ ...SPRING_SNAPPY }}`), `raw motion values fail` (`duration-300`, `ease-[cubic-bezier(0,0,1,1)]`, `transition-all`, `{ duration: 0.3 }`, `{ stiffness: 200 }` → 5 `motion-values`), `motion imports stay in shared/motion` (`src/app/a.tsx` importing `motion/react` and `src/components/shared/motion/x.tsx` importing `framer-motion` → 2), `exactly one reduced-motion block` (0 and 2 fail).
- [ ] Step 2: `bun run test tests/rules/motion.test.ts` → FAIL.
- [ ] Step 3: implement; register "motion values", "motion imports", "reduced motion" in `RULES`.
- [ ] Step 4: `bun run check` → PASS.
- [ ] Step 5: commit `feat(motion): architecture checks`.

### Task 3: Interaction components

**Files (all `templates/stack/src/components/shared/motion/`):** `press.tsx`, `tab-indicator.tsx`, `animated-number.tsx`, `expanding-card.tsx`, `morph-icon.tsx`, `expanding-button.tsx`, `slide-direction.tsx`, `theme-switch.tsx`. Modify `theme.css` (add `[data-theme="dark"]` overrides equal to the dark media block, and `[data-theme="light"]` opt-out).
- Test: `templates/stack/tests/components/shared/motion/interaction.test.tsx`

**Interfaces:**
- `Press({children, className?, ...button props})`: `motion.button` with `whileTap={{scale: PRESS_SCALE}}`, `SPRING_SNAPPY`.
- `TabIndicator({tabs: {id, label}[], value, onChange})`: active underline with shared `layoutId`.
- `AnimatedNumber({value, format?})`: springs to `value`; renders final text immediately under reduced motion.
- `ExpandingCard({summary, children})` and `ExpandingButton({icon, label, onClick})`: `layout` + `SPRING_LAYOUT`.
- `MorphIcon({state: "a" | "b", a, b})`: cross-fade + rotate between two icons.
- `SlideDirection({index, children})`: `direction(prev, next): 1 | -1 | 0` exported; forward enters from right.
- `ThemeSwitch()`: cycles system/light/dark, sets `document.documentElement.dataset.theme`, stores in `localStorage["theme"]`, uses `document.startViewTransition` when present.

- [ ] Step 1: tests `direction` (`direction(0,2)===1`, `(2,0)===-1`, `(1,1)===0`), `tab change calls onChange with id`, `rapid A→B→A leaves indicator under A`, `AnimatedNumber shows final value under reduced motion`, `ThemeSwitch cycles and persists` (system→light→dark→system; dataset and storage set; system removes both).
- [ ] Step 2: run file → FAIL.
- [ ] Step 3: implement.
- [ ] Step 4: run file → PASS.
- [ ] Step 5: commit `feat(motion): interaction components`.

### Task 4: List components

**Files:** `sortable-list.tsx` (animated sorting + drag and drop via `Reorder`), `motion-rows.tsx`, `undoable-removal.tsx`, `selection-stack.tsx`, `swipe-row.tsx`, `empty-state.tsx`, `stagger.tsx`.
- Test: `templates/stack/tests/components/shared/motion/lists.test.tsx`

**Interfaces:**
- `SortableList<T>({items, getId, onReorder, render})`; keyboard: Alt+ArrowUp/Down moves the focused item and calls `onReorder`.
- `MotionRows<T>({rows, getId, render})`: `layout` only when `rows.length <= LAYOUT_ROW_LIMIT`; exports `animatesLayout(count): boolean`.
- `useUndoableRemoval<T>({onCommit, timeoutMs = 5000})` → `{pending: T[], remove(item), undo(item)}`.
- `SelectionStack({count, children})`: selected cards stack with offset `index * 4px`, max 3 visible, count badge.
- `SwipeRow({actions, children})`: opens past half of `SWIPE_ACTION_WIDTH` per action or fling `< -SWIPE_OPEN_VELOCITY` (add `SWIPE_ACTION_WIDTH = 72`, `SWIPE_OPEN_VELOCITY = 300` to constants); exports `settle(offset, velocity, width): number`.
- `EmptyState({empty, children, fallback})`: cross-fades between list and empty fallback with `RISE_OFFSET`.
- `Stagger({children})`: children enter with `stagger(i)`.

- [ ] Step 1: tests `undo before timeout restores and never commits`, `undo after timeout is a no-op and onCommit ran once`, `animatesLayout(100) true, (101) false`, `settle` (offset −40 width 72 → −72; −30 → 0; −10 with velocity −400 → −72), `Alt+ArrowDown reorders`.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: run → PASS.
- [ ] Step 5: commit `feat(motion): list components`.

### Task 5: Feedback components

**Files:** `route-progress.tsx` (top bar during pending navigation; constants `ROUTE_PROGRESS_TRICKLE = 8`, `ROUTE_PROGRESS_CAP = 0.9`, `ROUTE_PROGRESS_TIMEOUT_MS = 8000`), `progress-bar.tsx` (determinate, `role="progressbar"`), `reveal.tsx` (skeleton → content cross-fade in one grid cell so nothing shifts), `field-feedback.tsx` (invalid shake on `x`, saved tick), `hold-to-confirm.tsx`, `floating-toolbar.tsx` (appears when `count > 0`, slides from bottom).
- Test: `templates/stack/tests/components/shared/motion/feedback.test.tsx`

**Interfaces:**
- `HoldToConfirm({onConfirm, label, children})`: pointer or Space/Enter held for `HOLD_TO_CONFIRM_MS` fires once; release or pointer leave earlier cancels.
- `Reveal({ready, skeleton, children})`. `FieldFeedback({error?: string, saved?: boolean, children})`: re-shakes when `error` changes. `ProgressBar({value, max})` clamps 0..max. `FloatingToolbar({count, children})`.

- [ ] Step 1: tests (fake timers) `hold fires at 1000 ms once`, `release at 999 ms does not fire`, `pointer leave cancels`, `Space hold fires`, `ProgressBar clamps -5 and 150` (aria-valuenow 0 and max), `FloatingToolbar hidden at 0`.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: run → PASS.
- [ ] Step 5: commit `feat(motion): feedback components`.

### Task 6: Decorative components

**Files:** `magnetic.tsx`, `spotlight.tsx`, `particles.tsx` (burst of 8 dots from the trigger, accent colour, removed after `DURATION.slow`), `overscroll.tsx` (rubber-band translate with resistance `offset * 0.3`, capped at `--spacing-6` 44px).
- Test: `templates/stack/tests/components/shared/motion/decorative.test.tsx`

**Interfaces:**
- `Magnetic({children, strength = 0.2})`, `Spotlight({children})`, `useParticles(): {burst(el), node}`, `Overscroll({children})`; all return children untouched with no listeners when `useReducedMotion()` is true or `(pointer: fine)` does not match (pointer-driven ones).
- Exports `rubberBand(offset): number`.

- [ ] Step 1: tests `reduced motion: no pointermove listener and no transform` (spy `addEventListener`), `rubberBand(100)===30`, `rubberBand(1000)===44`, `burst under reduced motion renders nothing`.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: run → PASS.
- [ ] Step 5: commit `feat(motion): decorative components`.

### Task 7: Sample page, skill, docs, gates

**Files:** Modify `templates/stack/src/app/(dashboard)/overview/page.tsx` and `overview-stats.tsx` (AnimatedNumber values, Stagger cards, Reveal), add `templates/stack/src/app/(dashboard)/overview/activity.tsx` (TabIndicator + MotionRows + SwipeRow + undo + FloatingToolbar + HoldToConfirm). Create `skills/dashboard-motion/SKILL.md` (8 rules, token table, 24 patterns with when/never, decorative limits, wrong/right per rule, check command). Update `README.md`, `CHANGELOG.md` (Unreleased Added), `skills/dashboard-design/SKILL.md` (pointer to motion; shimmer note now global rule), `skills/dashboard-stack/SKILL.md` file list.

- [ ] Step 1: `bun run check` in plugin → PASS.
- [ ] Step 2: `bash $S/sync.sh` then `bash $S/gate.sh` for e2e-pg, e2e-mongo, e2e-pgcf, e2e-d1 with `test:ci` → all PASS.
- [ ] Step 3: pg `next build` and d1 OpenNext build → PASS.
- [ ] Step 4: commit `feat(motion): sample page and dashboard-motion skill`.
