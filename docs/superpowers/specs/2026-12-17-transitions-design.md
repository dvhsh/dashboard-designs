# Transitions: the rest of the motion kit, plus an expressive tier

David sent four lists of UI transitions (about 50 items) to have "at our disposal". Apps will not use all of them. `dashboard-motion` already ships about 15 of them. This phase fills in the rest, sharpens the motion principles from the lists, and adds a looser tier for the playful effects that break the strict rules.

## Intent

Any effect from the lists is one import away in every app, already tuned and accessible, with the strict dashboard look kept where data lives. The playful effects are allowed, but kept away from tables, forms and data views.

## Goals

- **Two tiers, one skill (approach A).**
  - The strict tier stays in `src/components/shared/motion/` and follows every current rule.
  - The expressive tier lives in `src/components/shared/motion/expressive/`. It has its own tokens in `src/constants/motion.ts` (`EXPRESSIVE` namespace): bounce is allowed, and durations may reach 600 ms.
  - The expressive tier still respects reduced motion (static end state), still animates transform and opacity only (SVG path length, filters and clip-path allowed where the effect needs them), and stays interruptible.
  - An arch rule (`motion-expressive`) fails any import of `shared/motion/expressive/` from `components/data-views/`, `components/charts/`, form components, or any file rendering a table. It also allows at most one expressive import per page file, the same idea as the decorative limit.
- **Principles from the third list** become rules or tokens:
  - Ease in-out for moves: `EASE_IN_OUT` token, only for elements that travel on screen while visible. Enters and exits stay ease-out.
  - Exits shorter: `exitDuration(d)` returns about 0.62 of the entry (a golden-ratio step down). Shared enter/exit components use it.
  - Popovers start at 0.95: a `POPOVER_SCALE = 0.95` token. Menus, popovers and dropdowns scale from 0.95 and fade, from their trigger's side (origin-aware).
  - Dropdowns about 250 ms: dropdowns use `DURATION.base` in, the shorter exit out. 190/310 stays the scale; no 250 token.
  - Stagger list rows and no bounce on everyday UI are already rules.
  - Squash and stretch, anticipation, follow-through and arcs are allowed only in the expressive tier. The skill gives one example of each.
- **New strict components.** Each one picks up an existing pattern where one exists.
  - `PopoverMotion` / origin-aware menu: the scale-from-trigger wrapper every menu, dropdown and popover uses.
  - `MenuMorph` / dropdown morph: one surface that resizes between menu panels.
  - `ProgressButton` / button to progress: the button becomes its own progress bar, then a tick, then back.
  - `SearchExpand`: icon to field, focus on open, Escape closes.
  - `Odometer`: digits roll per place. `AnimatedNumber` stays for counting.
  - `NumberPop`: a changed value pops in.
  - `TextSwap` / text state swaps: "Save" to "Saving" to "Saved", width animated through layout.
  - `CheckDraw` / checkmark draw, success check, checkbox check: one SVG path-length draw. Checkbox and success state both use it.
  - `ToggleSquash`: switch thumb stretches while travelling (critically damped, so it stays strict).
  - `DragLift` added to `SortableList`: lift scale and shadow on pick-up.
  - `ThemeSwitch` wipe: a circular clip-path view transition from the click point. It falls back to the current fade.
  - `ToastStack`: the existing `Toaster` stacks, and expands on hover or focus.
  - `AvatarGroup`: a fan-out on hover or focus, with names for screen readers.
  - `ShimmerText`: "Thinking…" or "Loading…" text, for streaming states.
  - `TextReveal`: a heading reveals by word on first paint, through `Stagger`.
  - `InputClear`: the value dissolves when the field is cleared.
  - `LearnMoreHover`: the arrow nudges and the underline grows.
- **New expressive components** in `expressive/`:
  - `LikeButton` / liquid heart: the fill rises, then the heart bounces.
  - `GooeyPlus`: a plus that splits into options, with an SVG goo filter.
  - `TextDecode`: characters scramble, then settle.
  - `Confetti`: a burst on `useParticles`.
  - `Tilt` / 3D tilt and velocity tilt: tilt follows the pointer, or the drag velocity.
  - `CardStack`: stacked cards fan apart on hover.
  - `CarouselDepth`: neighbours scale and dim.
  - `OrganicShimmer`: a soft moving gradient.
  - `Magnetic`, `Spotlight`, `Overscroll` and particles move here too. They are decorative already.
- **A gallery page (picked by David: a flagged template route).** `/motion` lives in the template. It answers `notFound()` unless `MOTION_GALLERY=1`, and it stays out of `NAV`. The bench sets the flag, so the a11y and mobile benches run on it.
  - The page lists every component with its tier.
  - A test fails when a component file exists in `shared/motion/` without a gallery entry.
- **Skill.** `dashboard-motion` gains the new tokens, a strict pattern table, an expressive table with when and never for each entry, and the new rules. The description triggers gain each new name.

## Non-goals

- Page-to-page route transitions, beyond the existing slide direction.
- Lottie, Rive or any animation library other than `motion`.
- Sound or haptics.
- Wiring every new component into existing pages. The dashboard pages adopt only the obvious ones:
  - `PopoverMotion` on existing menus.
  - `TextSwap` and `ProgressButton` on the settings save buttons.
  - `CheckDraw` in `FieldFeedback`.
  - The theme wipe.

## Anti-goals

- An expressive effect in a table, form or data view.
- Anything that moves under reduced motion, beyond a fade.
- A new animation dependency.
- A timing number outside `src/constants/motion.ts`.
- Layout shift from a text or number swap.
- Text that screen readers hear scrambled. `TextDecode`, `Odometer` and `ShimmerText` expose the final text only.

## Approaches

- **A. One skill, two tiers, components shipped (picked by David).** There is one place to look, and the expressive tier is fenced by a rule.
- B. A separate `dashboard-expressive` skill. Cleaner if expressive work grows, but there would be two places for "how do I animate X".
- C. Recipes only, with nothing shipped. Leaner apps, but nothing is tested or ready, which goes against "at our disposal".

## Constraints

- House rules apply:
  - Arrow functions, file headers and JSDoc.
  - Tests mirror `src/`, with no markup tests and no BS tests. Test behaviour: callbacks, timing, keyboard and reduced-motion branches.
- Only `shared/motion/` imports `motion`. `expressive/` is inside it.
- No new dependencies.
- Gates:
  - The four apps green.
  - pg build and d1 OpenNext build.
  - The a11y and mobile benches, including `/motion`.
  - Plugin `bun run check`.

## Settled by Claude

- **The expressive token namespace allows 600 ms and bounce (damping ratio of about 0.5).** David said playful is fine there. Cost if wrong: retune one constant.
- **No 250 ms token.** Dropdowns use `base` (190 ms). The lists' 250 sits between two steps, and the golden scale wins. Cost if wrong: one token.
- **Exits at 0.62 of the entry.** One golden step down. Cost if wrong: one constant.
- **`ToggleSquash` and `DragLift` are strict.** Both stay critically damped and only stretch along the direction of motion.
- **The existing decorative components move into `expressive/`.** Their limits already match the tier. Imports are updated in place.
- **Where the kit lives.** Everything goes in `templates/stack`, where `shared/motion/` already lives. All four scaffolded apps (pg, mongo, pgcf, d1) get it from there.
- **How `motion-expressive` spots forbidden files.** It checks each file alone, with no import following:
  - A file is fenced when its path is under `components/data-views/`, `components/charts/` or `components/records/`.
  - A file is also fenced when it imports the shared table or form primitives, or renders `<form>` or `<table>`.
  - "At most one per page" counts distinct expressive components imported by one `page.tsx`.
- **The theme wipe** uses the View Transitions API wherever the browser has it. Without it, the theme fades as it does today. The mobile bench checks only that the theme changes.

## Left to the builder

- Exact tuning per effect.
- How the theme wipe finds the click point.
- Gallery layout.
- Whether `Odometer` and `NumberPop` share internals.

## Review (2026-12-17)

Built as planned, with these changes:
- **The CSS move curve is `ease-move` (`--ease-move`).** The `motion-values` rule bans the bare `ease-in-out` class.
- **`ui/checkbox.tsx` stays native.** The drawn tick is `CheckboxCheck` in `shared/motion/`: `ui/` may not import motion.
- **`TextSwap` keeps a visually hidden copy of the current text, not a live region.** The `live-regions` rule routes announcements through `announce()`, and a button's label is read on focus.
- **`ProgressButton` reports failures through `onError`** instead of rethrowing from a click handler.
- **`MOTION_GALLERY=true` is read at build.** The page is prerendered. `/motion` sits in `PARENT_LINKED` with `bench/lib/routes.ts` as its parent.
- **Seven wiring-only components are listed on `/motion`, not demoed:** `MotionProvider`, `RouteProgress`, `ToastItem`, `SheetPanel`, `MotionRows`, `FadeIn` and `Reveal`.
- **In the app, `SubmitButton` uses `TextSwap` and the name form's "Saved" uses `CheckDraw`.** `ProgressButton`, `PopoverMotion` and `MenuMorph` appear only on `/motion`. Settings saves are form actions, and the app has no menu component yet.
- **`HoldToConfirm`'s label is now `text-secondary-fg`.** The a11y bench found low contrast on `/motion`, and the red fill still signals danger.

Fixed after review. Each fix has a test that failed first:
- **`SearchExpand` no longer pulls focus back when the user tabs away from an empty field.** Only Escape returns focus to the button.
- **`CarouselDepth` marks the slides that are not current `inert`.** They were hidden from screen readers but still took focus.
- **`GooeyPlus` renders its menu only while open.** A press or focus outside closes it.
- **`motion-expressive` now also catches relative and dynamic imports.**
- **Two `LikeButton`s no longer share an SVG id.**
- **`AvatarGroup` puts each name inside its item as hidden text,** and the caller names the group.
- **`TextSwap`, `SearchExpand` and `GooeyPlus` check reduced motion themselves,** so nothing travels outside `MotionProvider`. Under reduced motion, `GooeyPlus` lists its actions in a column.

Rulings, not fixes:
- **`ProgressButton` setting state after unmount is not a defect.** React 19 ignores it, and `busy` is a ref per instance, so a remount starts clean.

No deferred minors.
