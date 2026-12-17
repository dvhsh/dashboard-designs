# Design rules: the first UI/UX skill

Approved by David 2026-12-17 ("yes approved, √φ for type is fine so lock in here").

## Intent

Generated dashboards look consistent and considered by default. UI/UX rules come as several skills; this is the first: general design rules. Each rule ships as tokens in the templates, an example, and an architecture check that fails the build when broken. David: "we need rules we need enforcement we need examples / templates."

## Goals

- `skills/dashboard-design/SKILL.md`: the rules, token tables, a before/after example per rule, how to check a page.
- Tokens in the generated app, one source of truth: `src/app/theme.css` (Tailwind v4 `@theme`), imported by create-next-app's `globals.css`.
- Example components and a sample page that use every rule.
- Architecture rules that fail on off-system values.

## Non-goals

- Component-level, layout, motion, copy or accessibility rules beyond what these rules need: later skills.
- A full component library. shadcn primitives in `src/components/ui/` stay; they are restyled through the tokens.

## Anti-goals

- Arbitrary values that bypass the tokens (`p-[13px]`, `bg-[#fff]`).
- Spinners as content placeholders.
- Layout shift when content replaces its skeleton.

## Approaches

- **Rules + tokens + enforcement (picked by David).** Fits how the repo already enforces arrow functions and driver isolation.
- Rules only in SKILL.md. Rejected: nothing checks them.
- Rules + tokens, no checks. Rejected: drift comes back on the first edit.

## The rules

**Golden ratio everywhere.** Scales grow by φ = 1.618.

| Scale | Rule | Values |
|---|---|---|
| Spacing | 4px base, each step ×φ, rounded to the nearest 4 | 4, 8, 12, 16, 28, 44, 72, 116 |
| Type | √φ (1.272) steps from 16; every second step is a φ step | 12, 13, 16, 20, 26, 33, 42 |
| Radius | outer radius on the spacing scale; inner = outer − padding (floor 0) | `concentric(outer, padding)` |

Spacing tokens replace Tailwind's default spacing scale; only these steps exist as `p-*`, `gap-*`, `m-*`, `space-*`, `inset-*`.

**Concentric radius.** A rounded box inside a rounded box with padding `p` uses radius `outer − p`. A CSS custom property per surface (`--radius-outer`, `--pad`) and a `.concentric` utility compute it with `calc()`; `concentric()` in `src/utils/` does the same for inline cases.

**Surface elevation.** Four levels, 0 (page) to 3 (popover/dialog). Each level is one surface colour and one shadow; higher levels are lighter in dark mode and carry more shadow in light mode.

**Three-layer depth.** Every elevation shadow has exactly three layers: ambient (large blur, low alpha), contact (small offset, tight blur, higher alpha), edge highlight (1px inset top, white at low alpha). Tokens `--shadow-1..3`; level 0 has none.

**60:30:10 colour.** Three roles: dominant (page and level-0/1 surfaces, ~60% of area), secondary (panels, muted text, borders, ~30%), accent (primary actions, focus, selection, ~10%). Status colours (danger, warning, success) sit outside the split and appear only for state. Light and dark themes ship with the same roles.

**Skeleton loaders.** Every async region has a skeleton built from `<Skeleton>` blocks that matches the final layout's size, so nothing shifts. Every route has a `loading.tsx` (existing rule); `RouteSkeleton` gets its look here. Suspense fallbacks in a page are skeletons too. Spinners only inside buttons for in-flight actions. Shimmer stops under `prefers-reduced-motion`.

## Templates

`src/app/theme.css`; `src/components/shared/`: `surface.tsx` (level prop), `card.tsx` (concentric radius), `skeleton.tsx`, `card-skeleton.tsx`, restyled `route-skeleton.tsx`; a sample page (`src/app/(dashboard)/overview/` with page and loading) using all of them.

## Enforcement (architecture tests)

- No arbitrary Tailwind values for spacing, colour, radius, shadow, font size (`-[`…`]` on those utilities).
- No raw colours (`#hex`, `rgb(`, `hsl(`, `oklch(`) in `src/` outside `theme.css`.
- No default-scale spacing steps that are not tokens (e.g. `p-5`).
- No `shadow-*` other than the elevation tokens; no `rounded-*` inside a padded surface other than the concentric utility.
- Suspense in `src/app` has a `fallback` that renders a `*Skeleton`; no spinner component outside `src/components/ui/button`.

## Calls made (Claude's)

- Type uses √φ, not φ: pure φ jumps 16 → 26 → 42, too coarse for dense dashboards. Approved by David.
- Light and dark both ship, same roles.
- Spacing values are rounded to the 4px grid, so ratios between neighbours drift from φ at the small end (4 → 8).

## Left to the builder

Exact colour values (OKLCH), shadow alphas, shimmer timing, sample page content, how the arbitrary-value check tokenises class strings.

## Verification

Plugin check; the four generated apps: typecheck, lint, tests with coverage, `next build`. One review at the end.

## Review (2026-12-17)

Built as planned, with these changes: no `concentric()` TS helper (the `concentric` CSS utility covers it); radius classes live in `ui/` and `shared/` because a static check cannot see nesting; the offline page takes its text colour from `PWA_APP.textColor`, since the light page background made the old fixed light text unreadable.

Fixed after review, each with a test that failed first: class strings inside template `${...}` expressions and next to JSX apostrophes are now checked; shadow colours (`shadow-accent/20`) pass while `drop-`, `inset-` and `text-shadow-*` fail; `basis`, `start`, `end`, `indent`, `border-spacing`, `inset-s/e` and numeric `max-w` are on the spacing scale; in-page anchors (`href="#add"`) are not colours; the Suspense check reads only the `fallback={...}` expression; button components may spin. Also: shadcn names (`rounded-md`, `shadow-sm`, `h-9`, `bg-black/50`) map onto the tokens so primitives in `ui/` render; skeleton rows use `h-lh` at the text size they replace, so cards no longer grow 8px on load; `RouteSkeleton` announces "Loading…" instead of an empty live region; SKILL.md matches the code (exemptions, `concentric` outside a frame, wrong example marked).

No deferred minors.
