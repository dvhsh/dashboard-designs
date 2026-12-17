# Motion rules: the second UI/UX skill

Draft for David's approval, 2026-12-17.

## Intent

Generated dashboards feel responsive and calm by default. Every motion has a job: confirm an action, show where something went, or keep context while content changes. Same shape as `dashboard-design`: rules, tokens, enforcement, examples. David: "yes use motion", "real comps is good and rules yes". Reference implementation: cps dash (`~/Documents/dev/cps-sh/dash`, `src/constants/motion/tokens.ts`, `src/components/shared/`).

## Goals

- `skills/dashboard-motion/SKILL.md`: rules, token table, when to use each of the 24 patterns, a wrong/right example per rule, how to check a page.
- Motion tokens in the template: CSS custom properties in `src/app/theme.css` and a TS mirror in `src/constants/motion.ts`, kept equal by a test.
- A shared component (or hook) for each of the 24 patterns below, used on the sample overview page where it fits.
- Architecture checks that fail on off-system motion.

## Non-goals

- Page-transition choreography beyond a route fade.
- Sound or haptics.
- Layout, copy and accessibility rules beyond what motion needs.

## Anti-goals

- Bounce or overshoot on data UI.
- Motion that delays content: nothing enters slower than the slowest token; long lists never wait on their tail.
- Animations that cannot be interrupted or that fight the pointer.
- Decoration that runs under `prefers-reduced-motion`.

## Approaches

- **`motion` (v12+, `motion/react`) plus tokens (picked by David).** Springs, layout animation, drag, gestures and interruption come built in; cps dash proves the components.
- CSS and in-house hooks. Rejected: sorting, drag, swipe and interruption would need hand-written FLIP and pointer code.

## Tokens (golden ratio)

| Token | Value | Use |
|---|---|---|
| `--duration-1` / `DURATION.fast` | 120 ms | press, hover, toggles |
| `--duration-2` / `DURATION.base` | 190 ms | most enters/exits (120 × φ) |
| `--duration-3` / `DURATION.slow` | 310 ms | larger surfaces, dialogs (190 × φ); the ceiling |
| `--ease-out` / `EASE_OUT` | `cubic-bezier(0.22, 1, 0.36, 1)` | every eased transition |
| `SPRING_SNAPPY` | stiffness 500, damping 45 | press, toggle, indicator |
| `SPRING_LAYOUT` | stiffness 300, damping 35 | reorder, expand, stack |
| `PRESS_SCALE` | 0.97 | pressed control |
| `STAGGER_STEP`, `STAGGER_MAX_STEPS` | 40 ms, 6 | list and section entrances |
| `RISE_OFFSET` | 8 px (spacing-2) | entering block rise |
| `HOLD_TO_CONFIRM_MS` | 1000 | destructive confirm |
| `LAYOUT_ROW_LIMIT` | 100 | rows above this skip per-row layout animation |

Springs are critically damped (ratio about 1): no bounce. Tailwind's default `duration-*` and `ease-*` scales are reset to these tokens.

## The rules

1. **Purpose.** Every animation confirms, orients or preserves context. None is decoration on data.
2. **Tokens only.** Durations, easings and springs come from the tokens.
3. **Interruptible.** State changes retarget the running animation (springs, `motion` values); nothing waits for an animation to finish before accepting input.
4. **Transform and opacity only** for animation; layout changes go through `motion`'s `layout`.
5. **Reduced motion.** One global CSS rule plus `MotionConfig reducedMotion="user"` in a single provider. Under it: no movement, opacity changes only; button spinners keep spinning.
6. **One import site.** `motion/react` is imported only by `src/components/shared/motion/` (provider and wrappers) and the pattern components, so the provider and tokens always apply.
7. **Direction means something.** Forward slides left, back slides right; new items enter where they will rest.
8. **Big lists stay still.** Above `LAYOUT_ROW_LIMIT` rows, no per-row layout animation.

## Patterns (all ship as components)

Interaction: button press, tab indicator, number counter, expanding cards, magnetic buttons, mouse spotlight, icon morphing, expanding buttons, slide direction, animated sorting, drag and drop, interruptible animations (a rule plus the shared spring setup, not its own component), animated undo.

Feedback and state: theme switching, progress indicators (route bar and determinate bar), skeleton transition (skeleton cross-fades to content with no shift), input feedback (invalid shake on transform, saved tick), elastic overscroll, swipe actions, hold to confirm, floating toolbar, particle feedback, multi-selection stacking, empty-state transition.

Decorative four (magnetic buttons, mouse spotlight, particle feedback, elastic overscroll): real components, with SKILL.md rules: at most one per view, never inside tables or forms, pointer-fine devices only where pointer-driven, off under reduced motion.

## Enforcement (architecture tests)

- No arbitrary `duration-[…]`, `delay-[…]`, `ease-[…]`, `animate-[…]`.
- No numeric literals for `duration`, `delay`, `stiffness`, `damping`, `bounce` in `transition` objects outside `src/constants/motion.ts`.
- `motion/react` and `framer-motion` imported only from allowed shared paths; `framer-motion` not at all.
- Exactly one `prefers-reduced-motion` rule in CSS (theme.css), the shimmer's folded into it.
- CSS tokens and TS tokens equal (test).
- `transition-all` banned; animate named properties.

## Calls made (Claude's)

- Durations on φ: 120, 190, 310 ms (cps uses 120/180/250).
- `RISE_OFFSET` 8 px to sit on the spacing scale (cps uses 6).
- Keep cps spring values and hold time.
- Interruptible animations is a rule plus shared spring config, not a component.

## Left to the builder

Component APIs, sample page placement, particle count and shape, overscroll resistance curve, test approach for gesture components (behaviour only, no markup or styling tests).

## Verification

Plugin check; four generated apps: typecheck, lint, tests with coverage, `next build` (pg) and OpenNext build (d1). One review at the end.
