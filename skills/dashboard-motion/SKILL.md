---
name: dashboard-motion
description: Use when adding or reviewing animation, transitions or interaction feedback in a dashboard-designs app - button press, tabs, counters, expanding cards, sorting, drag and drop, swipe, undo, theme switching, progress, skeleton-to-content, input errors, hold to confirm, toolbars, empty states, spotlight, magnetic buttons, particles, overscroll - or when motion feels slow, bouncy, janky or distracting. Stage 3 alongside dashboard-design. Triggers on "animate", "animation", "transition", "motion", "framer", "spring", "easing", "duration", "reduced motion", "micro-interaction", "feels janky".
---

# Dashboard motion rules

Motion comes from `motion` (`motion/react`), tokens in `src/constants/motion.ts` and `src/app/theme.css`, and the components in `src/components/shared/motion/`. The architecture tests (`tests/architecture/rules/motion.ts`) fail anything off-system. Never add an allowlist entry for a motion rule: use a token or a shared component, or add one.

## Tokens

Durations step by the golden ratio, like spacing.

| TS (`@/constants/motion`) | CSS | Value | For |
|---|---|---|---|
| `DURATION.fast` | `duration-fast`, `--duration-1` | 120 ms | press, hover, toggles |
| `DURATION.base` | `duration-base`, `--duration-2` | 190 ms | most enters and exits; the default |
| `DURATION.slow` | `duration-slow`, `--duration-3` | 310 ms | dialogs, large surfaces; the ceiling |
| `EASE_OUT`, `EASED` | `ease-out`, `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | every eased transition |
| `SPRING_SNAPPY` | | stiffness 500, damping 45 | press, toggle, indicator |
| `SPRING_LAYOUT` | | stiffness 300, damping 35 | reorder, expand, stack, counters |
| `PRESS_SCALE` | | 0.97 | pressed control |
| `RISE_OFFSET`, `SLIDE_OFFSET` | | 8, 28 px | entering rise, sliding panel |
| `stagger(i)` | | 40 ms steps, capped at 6 | list and section entrances |
| `HOLD_TO_CONFIRM_MS` | | 1000 | destructive confirm |
| `DRAG_ELASTIC` | | 0.1 | stretch past drag limits |
| `UNDO_TIMEOUT_MS` | | 5000 | undo window |
| `LAYOUT_ROW_LIMIT` | | 100 | rows above this skip layout animation |

Bare `transition-colors` and friends already use 190 ms and the curve. Springs are critically damped: no bounce anywhere.

## Rules

1. **Purpose.** Every animation confirms an action, shows where something went, or keeps context while content changes. Nothing moves to decorate data.
2. **Tokens only.** No `duration-300`, `ease-in-out`, `ease-[…]`, `delay-75` or `transition-all` anywhere. In files that import `motion`, no non-zero number for a timing or spring key (`duration`, `delay`, `staggerChildren`, `stiffness`, `dragElastic={0.1}`, …) outside `src/constants/motion.ts` (`motion-values`). Domain data elsewhere (`{ duration: 30 }` minutes) is not motion and passes.
3. **Interruptible.** Springs and motion values retarget mid-flight; nothing waits for an animation to end before taking input. Never chain `await animate(...)` before updating state.
4. **Transform and opacity only.** Animate `x`, `y`, `scale`, `rotate`, `opacity`. Size and position changes go through `layout`, never `height`/`width`/`top`.
5. **Reduced motion.** `MotionProvider` (root layout) sets `reducedMotion="user"`; one CSS rule in `theme.css` stops CSS motion (`reduced-motion` rule). Under it, things appear and fade; nothing travels. Components that do more (counters, pointer effects) check `usePrefersReducedMotion()`. Button spinners keep spinning.
6. **One import site.** Only `src/components/shared/motion/` imports `motion` (`import`, `export … from` or `require`); `framer-motion` is banned (`motion-imports`). Feature code composes the shared components.
7. **Direction means something.** Forward enters from the right, back from the left; new items enter where they will rest; toolbars rise from the edge they live on.
8. **Big lists stay still.** Above 100 rows, `MotionRows` renders plain rows: no layout, entrance or exit animation. Lists that can grow that long render through `VirtualList` (`dashboard-performance`).

```tsx
// wrong                                                   // right
<motion.div animate={{ height: 200 }}                       <ExpandingCard summary={...}>{detail}</ExpandingCard>
  transition={{ duration: 0.5, type: "spring", bounce: 0.4 }} />
<div className="transition-all duration-300" />            <div className="transition-colors" />
```

## Patterns

All live in `src/components/shared/motion/`.

| Pattern | Use | When / never |
|---|---|---|
| Button press | `Press` (any clickable) | every button; never on text links. Tabs, toggles and menus add `activateOn="pointerdown"` (`dashboard-performance`) |
| Tab indicator | `TabIndicator` | view switches; arrow keys move; pass `panelId` and give the panel `role="tabpanel"` and `aria-labelledby={tabId(panelId, value)}` |
| Number counter | `AnimatedNumber` | KPIs that change; never tables of numbers |
| Expanding cards | `ExpandingCard` | detail on demand; content around reflows |
| Magnetic buttons | `Magnetic` | decorative, see limits |
| Mouse spotlight | `Spotlight` | decorative, see limits |
| Icon morphing | `MorphIcon` | one control, two states (copy/copied) |
| Expanding buttons | `ExpandingButton` | icon toolbars; label is always the name |
| Slide direction | `SlideDirection` | steps, tabs, paging |
| Animated sorting, drag and drop | `SortableList` | user-ordered lists; Alt+Arrow moves |
| Interruptible animations | springs and motion values | everywhere (rule 3) |
| Animated undo | `useUndoableRemoval` + `MotionRows` | archive, remove; commits on leave. Pass `mutateAsync` as `onCommit` so the row stays hidden until the write settles |
| Theme switching | `ThemeSwitch` + `ThemeScript` | system, light, dark; view transition |
| Progress indicators | `RouteProgress`, `ProgressBar` | navigation; uploads and jobs |
| Skeleton transition | `FadeIn` (streamed), `Reveal` (client data) | every skeleton swap; no shift |
| Input feedback | `FieldFeedback` | shake on a new error, tick on save |
| Elastic overscroll | `Overscroll` | decorative, see limits |
| Swipe actions | `SwipeRow` | touch lists; Tab onto an action opens the row, Tab away shuts it |
| Hold to confirm | `HoldToConfirm` | irreversible actions only |
| Floating toolbar | `FloatingToolbar` | bulk actions for a selection |
| Particle feedback | `useParticles` | decorative, see limits |
| Multi-selection stacking | `SelectionStack` | showing what a bulk action touches |
| Empty-state transition | `EmptyState` | list to empty and back |
| Staggered entrance | `Stagger` | first paint of card grids and sections |

**Decorative limits** (`Magnetic`, `Spotlight`, `useParticles`, `Overscroll`): at most one per view; never inside tables, forms or dense data; pointer effects only on fine pointers; all off under reduced motion (built in). Particles mark rare wins (first project created), never routine saves.

## Wiring

The root layout renders `<ThemeScript />` first in `<body>`, then `<MotionProvider>` around everything, with `<RouteProgress />` inside it, and `suppressHydrationWarning` on `<html>`. `src/app/(dashboard)/overview/` shows the patterns together.

## Adding a pattern

Put it in `src/components/shared/motion/`, take every timing from the constants (add a token there and, for CSS, in `theme.css`), respect reduced motion, and test its behaviour (callbacks, timing, keyboard) in `tests/components/shared/motion/`, not its markup.

## Check

```bash
bun run test tests/architecture tests/components
```

Then try it with reduced motion on, with keyboard only, and on a touch device.
