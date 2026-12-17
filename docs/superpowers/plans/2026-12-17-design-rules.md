# Design Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the first UI/UX skill, `dashboard-design`: golden-ratio tokens, concentric radius, three-layer elevation, 60:30:10 colour and skeleton loaders, each with tokens in the templates, an example and an architecture check.

**Architecture:** One CSS file (`src/app/theme.css`, Tailwind v4 `@theme`) is the only place values live. Shared components consume the tokens. A new architecture rule module, `tests/architecture/rules/design.ts`, fails any `src/` file that steps off the tokens; the plugin's own tests cover each check with fixtures.

**Tech Stack:** Tailwind CSS v4, Next.js App Router, Vitest, the repo's architecture-test harness.

**Spec:** `docs/superpowers/specs/2026-12-17-design-rules-design.md`

## Global Constraints

- Arrow functions only; no `function` keyword.
- Every file has the header block (`@file`, `@author {{owner}} (@{{github}})`, `@created {{created}}`, `@description`, `@whererun`) and JSDoc on exports. Plugin files under `tests/` use `David Heffler (@dvhsh)` and `2026-12-17`, like their neighbours.
- Tests live in `tests/` and mirror `src/`. No tests for markup or styling alone.
- No new dependencies.
- Spacing: `4, 8, 12, 16, 28, 44, 72, 116` (px). Type: `12, 13, 16, 20, 26, 33, 42` (px). φ = 1.618, √φ = 1.272.
- Elevation levels 0–3; each shadow is exactly three layers: ambient, contact, 1px inset top edge highlight.
- Colour roles: dominant, secondary, accent; status colours danger, warning, success outside the split. Light and dark ship.
- Spinners only inside buttons. Shimmer stops under `prefers-reduced-motion`.

## Review Focus

1. Tailwind classes built in template literals or `cn()` calls (`` `p-${n}` ``, `cn("p-[3px]")`): the arbitrary-value check reads every string literal in a `.tsx`/`.ts` file, not only `className="..."`.
2. Variant prefixes (`md:p-[3px]`, `hover:bg-[#fff]`, `dark:shadow-xl`, `!p-9`): checks strip `variant:` and `!` before matching.
3. Colours in non-class places: `style={{ color: "#fff" }}`, SVG `fill="rgb(...)"`, CSS files other than `theme.css`: the raw-colour check scans `.ts`, `.tsx`, `.css` in `src/`.
4. `p-0`, `p-px`, `gap-0`, `inset-0`, `w-full`, `h-screen`, `max-w-3xl`, `grid-cols-12`, `z-10`, `opacity-50`: legitimate classes that must not be flagged.
5. A `<Suspense>` whose `fallback` is a variable (`fallback={skeleton}`) or spans lines: the check accepts `fallback={<XSkeleton` or `fallback={xSkeleton}` across newlines, and flags a missing fallback or `fallback={null}`.

Each line has a test in Task 1.

---

### Task 1: Design architecture rules

**Files:**
- Create: `templates/stack/tests/architecture/rules/design.ts`
- Test: `tests/rules/design.test.ts`

**Interfaces:**
- Consumes: `read`, `sourceFiles`, `stripComments`, `type Violation` from `./files`.
- Produces (all `(root: string) => Violation[]`):
  - `checkArbitraryValues`: rule `arbitrary-values`. Flags `<utility>-[...]` and `<utility>-(...)` where utility is a spacing, sizing-by-spacing, colour, radius, shadow, font-size, leading or tracking utility. Scans every string literal in `src/**/*.{ts,tsx}`; exempt `src/components/ui/`.
  - `checkRawColors`: rule `raw-colors`. Flags `#hex` (3, 4, 6, 8 digits), `rgb(`, `rgba(`, `hsl(`, `hsla(`, `oklch(`, `oklab(`, `color-mix(` in `src/**/*.{ts,tsx,css}` except `src/app/theme.css` and `src/app/manifest.ts`.
  - `checkSpacingScale`: rule `spacing-scale`. Spacing utilities (`p`, `px`, `py`, `pt`, `pr`, `pb`, `pl`, `ps`, `pe`, `m*` same set, `gap`, `gap-x`, `gap-y`, `space-x`, `space-y`, `inset`, `inset-x`, `inset-y`, `top`, `right`, `bottom`, `left`, `w`, `h`, `size`, `min-w`, `min-h`, `max-h`, `translate-x`, `translate-y`, `scroll-m*`, `scroll-p*`) with a numeric step accept only `0`, `px`, `1`–`8` (negatives `-1`–`-8`). `w-1/2` fractions pass.
  - `checkShadows`: rule `shadows`. `shadow-*` accepts only `shadow-1`, `shadow-2`, `shadow-3`, `shadow-none`; bare `shadow` is flagged. `rounded-*` outside `src/components/ui/` and `src/components/shared/` accepts only `rounded-none`, `rounded-full` and the `concentric` utility (spec says "no rounded inside a padded surface"; a static check cannot see nesting, so radius lives in shared surfaces).
  - `checkSkeletons`: rule `skeletons`. In `src/**/*.tsx`: every `<Suspense` has `fallback={` whose expression names `*Skeleton` or `*skeleton`; `animate-spin` or a file/component named `*spinner*` outside `src/components/ui/` is flagged.
- Class tokenising: split string literal contents on whitespace; strip leading `!`, then everything up to the last `:` outside brackets.

- [ ] **Step 1: Write the failing tests** in `tests/rules/design.test.ts` using `project()` from `../_helpers/project`:
  - `"token classes pass"`: a page with `className="p-4 gap-8 -mt-2 p-0 p-px w-full w-1/2 h-screen max-w-3xl grid-cols-12 z-10 opacity-50 text-lg bg-accent shadow-2 rounded-full concentric"` and a `<Suspense fallback={<CardSkeleton />}>` → every check returns `[]`.
  - `"arbitrary values fail, with variants and in any string"`: `md:p-[3px]`, `hover:bg-[#fff]`, `` cn(`rounded-[10px]`) ``, `text-(--x)` → four `arbitrary-values` violations; same classes under `src/components/ui/x.tsx` → none.
  - `"raw colours fail outside theme.css"`: `style={{ color: "#fff" }}` in a tsx, `fill="rgb(0 0 0)"`, `a { color: oklch(0.5 0 0) }` in `src/app/other.css` → three `raw-colors`; the same in `src/app/theme.css` and `#fff` in `src/app/manifest.ts` → none. `#1` (a short non-colour) is not a colour: `"#1"` passes.
  - `"off-scale spacing fails"`: `p-9`, `!p-9`, `gap-0.5`, `w-64`, `-mt-10` → five `spacing-scale`; `p-8`, `-mt-8` → none.
  - `"only elevation shadows and shared radii"`: `shadow`, `shadow-xl`, `dark:shadow-lg` → three `shadows`; `rounded-lg` in `src/app/x/page.tsx` → one; `rounded-lg` in `src/components/shared/card.tsx` → none.
  - `"suspense needs a skeleton fallback and spinners stay in buttons"`: `<Suspense>`, `<Suspense fallback={null}>`, `<Suspense\n  fallback={<Spinner />}>` → three `skeletons`; `fallback={cardSkeleton}` across a newline passes; `animate-spin` in `src/app/x/page.tsx` and a file `src/components/shared/loading-spinner.tsx` → two; `animate-spin` in `src/components/ui/button.tsx` → none.
- [ ] **Step 2: Run** `bun run test tests/rules/design.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `design.ts` per the Interfaces block.
- [ ] **Step 4: Run** `bun run test tests/rules/design.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(rules): design token checks`.

### Task 2: Tokens and shared components

**Files:**
- Create: `templates/stack/src/app/theme.css`
- Create: `templates/stack/src/components/shared/surface.tsx`, `card.tsx`, `skeleton.tsx`, `card-skeleton.tsx`
- Modify: `templates/stack/src/components/shared/route-skeleton.tsx`
- Modify: `templates/target/cloudflare/src/components/shared/metrics-chart.tsx`, `templates/target/cloudflare/src/app/admin/metrics/page.tsx` (onto tokens: `h-28` → `h-7`, `rounded-lg border p-4` → `Card`, `p-6` → `p-5`, colours to roles)
- Modify: `skills/dashboard-stack/SKILL.md` (scaffold step: `globals.css` starts with `@import "tailwindcss"; @import "./theme.css";` and nothing else)

**Interfaces:**
- `theme.css` resets Tailwind's scales (`--spacing-*: initial`, `--text-*: initial`, `--radius-*: initial`, `--shadow-*: initial`, `--color-*: initial`) and defines:
  - `--spacing-1`…`--spacing-8`: 4, 8, 12, 16, 28, 44, 72, 116 px (so `p-1`…`p-8`).
  - `--text-xs 12`, `--text-sm 13`, `--text-base 16`, `--text-lg 20`, `--text-xl 26`, `--text-2xl 33`, `--text-3xl 42` px, each with a line height.
  - `--radius-1`…`--radius-5`: 4, 8, 12, 16, 28 px; `--radius-full`.
  - `--shadow-1`…`--shadow-3`: three comma-separated layers each, last layer `inset 0 1px 0 …`.
  - Colours: `dominant`, `dominant-fg`, `secondary`, `secondary-fg`, `muted-fg`, `border`, `accent`, `accent-fg`, `danger`, `warning`, `success`, `surface-0`…`surface-3`, in OKLCH, light under `:root`, dark under `.dark` and `prefers-color-scheme: dark`. shadcn names (`background`, `foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `card`, `popover`, `ring`, `input`, `destructive`) alias the roles so `src/components/ui/` keeps working.
  - `@utility surface-0`…`surface-3`: background `--color-surface-N`, shadow `--shadow-N` (none at 0).
  - `@utility concentric`: `border-radius: max(0px, calc(var(--radius-outer) - var(--pad)))`.
  - `@utility shimmer` with a keyframe; `@media (prefers-reduced-motion: reduce)` sets `animation: none`.
- `Surface({ level: 0|1|2|3, as?, className?, children })`: `surface-N`.
- `Card({ className?, children })`: a level-1 `Surface` that sets `--radius-outer: var(--radius-5)` and `--pad: var(--spacing-4)`, `rounded-5 p-4`; children use `concentric`.
- `Skeleton({ className? })`: `aria-hidden` block, `bg-secondary shimmer concentric`.
- `CardSkeleton()`: a `Card` with skeleton lines sized like a card's title and two text rows.
- `RouteSkeleton()`: keeps `aria-busy`/`aria-live`, renders a heading-sized `Skeleton` and a grid of three `CardSkeleton`.

- [ ] **Step 1:** Write `theme.css` and the components. No unit tests (styling only, per the no-BS-tests rule); Task 3's architecture tests and build check them.
- [ ] **Step 2:** Migrate the Cloudflare metrics chart and page onto tokens.
- [ ] **Step 3:** Update the scaffold step in `skills/dashboard-stack/SKILL.md`.
- [ ] **Step 4: Commit** `feat(design): tokens and shared surfaces`.

### Task 3: Wire the rules, sample page, gate

**Files:**
- Modify: `templates/stack/tests/architecture/architecture.test.ts` (register the five checks as `"arbitrary values"`, `"raw colors"`, `"spacing scale"`, `"shadows and radii"`, `"skeletons"`)
- Create: `templates/stack/src/app/(dashboard)/overview/page.tsx`, `loading.tsx`, and `src/components/shared/overview-stats.tsx` (async server component, three `Card`s with a label and value, wrapped in `<Suspense fallback={<CardSkeleton />}>` in the page)
- Modify: `tests/architecture/config.ts` if `(dashboard)` needs listing (boundaries, folder map)

**Interfaces:**
- Consumes: Task 1 checks, Task 2 components.

- [ ] **Step 1:** Register the checks. Run the gate on all four apps (`gate.sh <app> <variant> <target> test:ci`). Expected: PASS; any violation in existing templates is fixed in the template, not allow-listed.
- [ ] **Step 2:** Add the sample page; `page.tsx` exports `metadata = { title: "Overview" }` and only composes.
- [ ] **Step 3:** Run the gate on all four apps and `next build` on postgres+coolify and d1+cloudflare (`opennextjs-cloudflare build`). Expected: PASS.
- [ ] **Step 4: Commit** `feat(design): enforce design rules, sample overview page`.

### Task 4: The skill and docs

**Files:**
- Create: `skills/dashboard-design/SKILL.md`
- Modify: `README.md` (skill list), `CHANGELOG.md` (Unreleased, Added), plugin manifest if it lists skills

**Interfaces:**
- SKILL.md frontmatter `name: dashboard-design`, description with triggers ("design rules", "spacing", "shadows", "elevation", "colours", "skeleton", "make it look good"). Sections: the six rules, each with the spec's values, a wrong/right class example, and the architecture rule that enforces it; the token tables; how to add a token (edit `theme.css` only); how to check a page (`bun run test tests/architecture`).

- [ ] **Step 1:** Write SKILL.md, README and CHANGELOG entries.
- [ ] **Step 2: Run** `bun run check` in the plugin. Expected: PASS.
- [ ] **Step 3: Commit** `docs: dashboard-design skill`.

Then one whole-branch review.

## Rulings in the plan

- Spec names a `concentric()` helper in `src/utils/`; dropped: inline styles would bypass the tokens, and the `concentric` CSS utility covers every case. Cost if wrong: a three-line helper later.
- Resetting `--spacing-*` also removes numeric `w-*`/`h-*` steps beyond the scale; sizes come from the same scale, fractions, `full`, `screen` and `max-w-*`. Cost if wrong: a few layout sizes need a new token.
- "No `rounded-*` inside a padded surface" becomes "radius classes live only in `ui/` and `shared/`", because nesting is not visible to a static check.
