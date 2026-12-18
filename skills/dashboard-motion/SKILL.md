---
name: dashboard-motion
description: Use when adding or reviewing animation, transitions or interaction feedback in a dashboard-designs app - button press, tabs, counters, expanding cards, sorting, drag and drop, swipe, undo, theme switching, progress, skeleton-to-content, input errors, hold to confirm, toolbars, empty states, spotlight, magnetic buttons, particles, overscroll, origin-aware menus and popovers, dropdown morph, search expand, button to progress, text swaps, checkmark draw, toggle squash, odometer, number pop, shimmer text, text reveal, input clear, avatar fan-out, toast stack, theme wipe, drag lift, and the expressive tier (liquid heart like button, gooey plus, text decode, confetti, 3D and velocity tilt, card stack, carousel depth, organic shimmer) - or when motion feels slow, bouncy, janky or distracting. Stage 3 of the dashboard-designs flow. Triggers on "transitions", "micro-interactions list", "expressive", "playful", "confetti", "like button", "odometer", "text decode", "tilt", "popover", "dropdown", "animate", "animation", "transition", "motion", "framer", "spring", "easing", "duration", "reduced motion", "micro-interaction", "feels janky".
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
| `EASE_IN_OUT` | `ease-move`, `--ease-move` | `cubic-bezier(0.65, 0, 0.35, 1)` | something travelling while visible (a thumb, a slide); never enters or exits |
| `POPOVER_SCALE` | | 0.95 | menus, dropdowns and popovers start here, never from 0 |
| `exitDuration(d)`, `EXIT_RATIO` | | 0.62 × entry | every exit: one golden step shorter than its entrance |
| `CHECK_DRAW`, `ODOMETER_SPRING`, `PROGRESS_DONE_MS`, `SQUASH_STRETCH`, `DRAG_LIFT_SCALE`, `STACK_SCALE_STEP`, `STACK_VISIBLE` | | 190 ms, layout spring, 1500, 1.15, 1.03, 0.05, 3 | the patterns of the same names |
| `EXPRESSIVE` | | 0.6 s, spring damping ratio ≈ 0.5, overshoot 1.2 | expressive tier only |
| `TILT_MAX_DEG`, `DECODE_STEP_MS`, `CONFETTI_COUNT`, `CAROUSEL_SIDE_SCALE`, `SHIMMER_DRIFT` | | 8, 30, 24, 0.85, 8 s | expressive patterns |

Bare `transition-colors` and friends already use 190 ms and the curve. Strict springs are critically damped: no bounce. Dropdowns run `DURATION.base` in and `exitDuration(DURATION.base)` out; there is no 250 ms token.

## Rules

1. **Purpose.** Every animation confirms an action, shows where something went, or keeps context while content changes. Nothing moves to decorate data.
2. **Tokens only.** No `duration-300`, `ease-in-out`, `ease-[…]`, `delay-75` or `transition-all` anywhere. In files that import `motion`, no non-zero number for a timing or spring key (`duration`, `delay`, `staggerChildren`, `stiffness`, `dragElastic={0.1}`, …) outside `src/constants/motion.ts` (`motion-values`). Domain data elsewhere (`{ duration: 30 }` minutes) is not motion and passes.
3. **Interruptible.** Springs and motion values retarget mid-flight; nothing waits for an animation to end before taking input. Never chain `await animate(...)` before updating state.
4. **Transform and opacity only.** Animate `x`, `y`, `scale`, `rotate`, `opacity`. Size and position changes go through `layout`, never `height`/`width`/`top`.
5. **Reduced motion.** `MotionProvider` (root layout) sets `reducedMotion="user"`; one CSS rule in `theme.css` stops CSS motion (`reduced-motion` rule). Under it, things appear and fade; nothing travels. Components that do more (counters, pointer effects) check `usePrefersReducedMotion()`. Button spinners keep spinning.
6. **One import site.** Only `src/components/shared/motion/` imports `motion` (`import`, `export … from` or `require`); `framer-motion` is banned (`motion-imports`). Feature code composes the shared components.
7. **Direction means something.** Forward enters from the right, back from the left; new items enter where they will rest; toolbars rise from the edge they live on.
8. **Big lists stay still.** Above 100 rows, `MotionRows` renders plain rows: no layout, entrance or exit animation. Lists that can grow that long render through `VirtualList` (`dashboard-performance`).
9. **Exits are shorter.** Anything with an enter and an exit leaves in `exitDuration(enter)`.
10. **Popovers grow from their trigger.** `PopoverMotion`: scale from `POPOVER_SCALE` at the trigger's edge, with a fade.
11. **Expressive stays fenced** (`motion-expressive`). Components in `shared/motion/expressive/` never sit in `components/data-views/`, `components/charts/`, `components/records/`, or a file that renders `<form>` or `<table>` or imports the `ui` table, input, select or checkbox. A `page.tsx` imports at most one. Squash and stretch, anticipation, follow-through, arcs and overshoot live only there.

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
| Change highlight | `useChangeFlash(value)` | a value or row that changes while the person looks (polled counts, live rows): spread its props on the element for a 1.2 s accent halo. The first value, and the first after loading, never flash |
| Shared element | `SharedElement` with `sharedName(kind, id)` | a list item that opens its own page: wrap the item's title and the page's `<h1>` with the same name, and the browser morphs one into the other (View Transitions; no config on Next 16.3+). One name per item, unique on the page |
| Hover menu | `HoverMenu` | hover submenus. Menu aim (`src/lib/ui/menu-aim.ts`) keeps the open submenu while the pointer crosses other items on its way there, on either side. Click and ArrowRight open it too. Click menus don't need it |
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

New strict patterns:

| Pattern | Use | When / never |
|---|---|---|
| Origin-aware menu | `PopoverMotion` | every menu, dropdown and popover; `side` is where it opens |
| Dropdown morph | `MenuMorph` | submenus and confirm steps inside one surface |
| Search expand | `SearchExpand` | search in a crowded toolbar; Escape returns focus |
| Button to progress | `ProgressButton` | one awaited action (publish, export); presses while busy do nothing; failures go to `onError` |
| Text state swap | `TextSwap` | Save, Saving, Saved; `SubmitButton` uses it for text labels |
| Checkmark draw | `CheckDraw`, `CheckboxCheck` | success ticks (`FieldFeedback`, Saved); a checkbox whose tick draws |
| Toggle squash | `ToggleSquash` | on/off settings (`role="switch"`) |
| Number odometer | `Odometer` | meters and totals that change in place; `AnimatedNumber` counts instead |
| Number pop-in | `NumberPop` | badge counts |
| Shimmer text | `ShimmerText` | "Generating…" while a stream runs |
| Text reveal | `TextReveal` | a page heading on first paint; never body text |
| Input clear | `InputClear` | clearable filters; the value empties at once, only the dissolve animates |
| Learn more hover | `LearnMoreHover` | a text link with an arrow |
| Avatar fan-out | `AvatarGroup` | who is on a record; names on focus too |
| Toast stack | `Toaster` | collapsed behind the newest; hover or focus expands and pauses |
| Theme wipe | `ThemeSwitch` | a circle from the click point (view transitions); others swap at once |
| Drag lift | `SortableList` | the dragged row lifts (scale 1.03, elevation 3) |

**Expressive tier** (`src/components/shared/motion/expressive/`, `EXPRESSIVE` tokens, bounce allowed):

| Pattern | Use | When / never |
|---|---|---|
| Liquid heart | `LikeButton` | likes and favourites on content; never on data rows |
| Gooey plus | `GooeyPlus` | a floating create menu; a real menu (arrows, Escape) |
| Text decode | `TextDecode` | one reveal moment (a key shown, access granted); screen readers get the final text |
| Confetti | `useConfetti` | rare wins only, never routine saves |
| 3D and velocity tilt | `Tilt` | a hero or showcase card; fine pointers only |
| Card stack hover | `CardStack` | a fan of reports or templates |
| Carousel depth | `CarouselDepth` | showcase slides (plans, onboarding); arrow keys |
| Organic shimmer | `OrganicShimmer` | a hero or empty state that should feel alive |
| Magnetic, spotlight, overscroll, particles | `Magnetic`, `Spotlight`, `Overscroll`, `useParticles` | one per view, as before |

Every expressive pattern shows its end state under reduced motion, stays interruptible, and keeps keyboard and screen readers whole.

## Wiring

The root layout renders `<ThemeScript />` first in `<body>`, then `<MotionProvider>` around everything, with `<RouteProgress />` inside it, and `suppressHydrationWarning` on `<html>`. `src/app/[locale]/(dashboard)/overview/` shows the patterns in use. `/motion` shows every one live: it answers 404 unless `MOTION_GALLERY=true` (read at build), is not in the nav, and the bench builds with it on, so `bench:a11y` and `bench:mobile` cover every pattern.

## Adding a pattern

Put it in `src/components/shared/motion/` (or `expressive/` if it bounces or decorates), add it to `GALLERY_ENTRIES` in `src/components/motion-gallery/entries.ts` with a demo (a test fails otherwise), take every timing from the constants (add a token there and, for CSS, in `theme.css`), respect reduced motion, and test its behaviour (callbacks, timing, keyboard) in `tests/components/shared/motion/`, not its markup.

## Check

```bash
bun run test tests/architecture tests/components
```

Then try it with reduced motion on, with keyboard only, and on a touch device.
