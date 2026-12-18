---
name: dashboard-a11y
description: Use when making or proving a dashboard-designs app accessible - WCAG 2.2 AA, a legal claim (EAA, EN 301 549, Section 508), an accessibility statement, a VPAT or ACR, keyboard-only use, screen readers, Windows high contrast, zoom and reflow, text spacing, target size, drag alternatives, sign-in that password managers can fill - or when bench:a11y reports keyboard, forced-colors, reflow, text-resize, text-spacing or target-size findings, or focus-outline, chart-alternative, no-positive-tabindex, drag-alternative, accessible-auth or skip-walk fails. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages, dashboard-email, dashboard-auth-methods, dashboard-principles, dashboard-mdx and dashboard-i18n. Triggers on "accessibility", "a11y", "WCAG", "screen reader", "VoiceOver", "NVDA", "keyboard navigation", "focus visible", "high contrast", "forced colors", "reflow", "zoom", "VPAT", "ACR", "conformance report", "accessibility statement", "EAA", "Section 508".
---

# Dashboard accessibility

The target is WCAG 2.2 AA. WCAG 3 is a draft and does not replace it. Automated scanners find
about a third of real problems, so every A and AA criterion has one of three proofs:

| Proof | Where | Runs |
|---|---|---|
| `bench:<id>` | `bench/a11y/` (ids in `bench/a11y/checks.ts`) | `bun run bench:a11y`, any finding fails |
| `rule:<id>` | `tests/architecture/rules/a11y.ts` | `bun run test` |
| `manual:<id>` | `docs/a11y/manual.md` | by a person, about 30 minutes per release |

`docs/a11y/acr.md` maps each criterion to its proof. A plugin test fails when a criterion is
missing, a proof id does not exist, or a row says Supports with no proof.

## Bench checks

`bench:a11y` runs every `benchRoutes()` page signed in, then `PUBLIC_ROUTES` (`/accessibility`)
signed out. Sign-in and register read the database even signed out, and the bench has none, so
`manual:sr-sign-in` covers them.

| Check | WCAG | Fails when |
|---|---|---|
| `axe` | many | any axe-core A/AA violation, phone and desktop, with and without reduced motion |
| `headings` | 1.3.1, 2.4.6 | not exactly one `h1`, or a skipped level |
| `keyboard` | 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 2.4.11 | first Tab stop is not "Skip to content"; focus stuck; a focusable element never reached; a stop with no outline and no shadow change; a stop covered at all 5 sample points |
| `forced-colors` | 1.4.11, 2.4.7 | the walk again with `forcedColors: "active"`: a stop without an outline (shadows are not painted) |
| `reflow` | 1.4.10 | the page scrolls sideways at 320 x 256 |
| `text-resize` | 1.4.4 | text clipped with the root at 200% |
| `text-spacing` | 1.4.12 | text clipped with line-height 1.5, letter 0.12em, word 0.16em, paragraph 2em |
| `target-size` | 2.5.8 | a desktop target under 24 x 24 whose 24 px circle meets another's (links in text exempt) |

Logic lives in `bench/lib/keyboard.ts`, `layout.ts` and `tap.ts` (tested in `tests/bench/`);
`bench/a11y/probes.ts` measures the page. Pages in `BENCH_SKIP` (such as `/settings`) need their
manual step instead.

The walk counts an element as "should be reached" when it is natively focusable or has
`tabindex >= 0`, is visible, not disabled, and not inside `[inert]`, `[aria-hidden="true"]`, a
closed `<dialog>`, or `[data-a11y-skip-walk]`. Roving groups count only their `tabindex=0` item.
The escape hatch needs an entry in `SKIP_WALK_ALLOWED` with a reason.

## Rules

| Rule | Fails |
|---|---|
| `focus-outline` | `outline-none` in a class string with no `focus-visible:outline-*` or `forced-colors:outline`. A ring alone vanishes in high contrast. Stricter than `focus-ring` in `dashboard-polish`. |
| `chart-alternative` | importing `lazy-cartesian-chart` or a chart `-impl` file outside `shared/charts/`. Use `AreaChart`, `BarChart` or `LineChart`: they wrap `ChartFigure` (summary plus Show data table). |
| `no-positive-tabindex` | `tabIndex` above 0. Fix the source order. |
| `drag-alternative` | `drag=`, `onDrag*` or `Reorder.` in a file not in `DRAG_REVIEWED`. Add a click or tap way first (WCAG 2.5.7), then list it with what that way is. |
| `accessible-auth` | `onPaste=` or `autoComplete="off"` in `(auth)/`, `components/auth/` or any file with a password or one-time-code field (WCAG 3.3.8). |
| `skip-walk` | `data-a11y-skip-walk` outside `SKIP_WALK_ALLOWED`. |

## Patterns in the template

- **Focus:** `theme.css` gives every `:focus-visible` a `2px solid var(--color-ring)` outline,
  offset 2px. Rings are extra. Forced colors recolours outlines and drops shadows.
- **Sticky bars:** `html` has `scroll-padding-top: var(--header-h)` and
  `scroll-padding-bottom: var(--bottom-bar-h)`. A page that adds a sticky bar sets the variable.
- **Forced colors:** surfaces, dialogs and sheets get a `CanvasText` border; progress fills,
  selected rows and the current page use `Highlight`. Test with Chrome DevTools, Rendering,
  "Emulate CSS media feature forced-colors".
- **More contrast:** under `prefers-contrast: more`, secondary text, muted text and borders step
  toward the main text colour.
- **Charts:** series differ by dash (`SERIES_DASH` in `constants/charts.ts`) as well as colour.
- **Reorder:** `SortableList` rows have Move up and Move down buttons (shown on hover and focus,
  always on touch) next to drag and Alt+Arrow. Each move is announced.
- **Tables:** `DataTable` is a static table (APG table pattern) with sort buttons in headers.
  Do not add `role="grid"` unless you build the whole arrow-key model; a grid that is only half
  there is worse than a table.
- **Announcements:** only through `announce()` (`dashboard-feedback`).
- **Touch targets:** 44 px on phones (`dashboard-mobile`); 24 px on desktop here.

## Statement and ACR

- `/accessibility` is public (`PUBLIC_PATHS`) and linked from the sidebar footer, the drawer and
  every sign-in card, in the same place on every page (WCAG 3.2.6). It reads
  `A11Y_STATEMENT` in `src/constants/a11y.ts` (target, review date, known limitations) and
  `A11Y_CONTACT` (an email or URL; unset shows the usual support channel, never a broken link).
- Before claiming conformance: run `bench:a11y`, `bench:mobile` and the tests, run the manual
  pass, list anything that fails in `A11Y_STATEMENT.limitations`, mark its ACR row Partially
  Supports or Does Not Support, fill in the ACR header, and sign. This is a template, not legal
  advice.

## Manual pass

`docs/a11y/manual.md` has one section per id the ACR names: `sr-sign-in`, `sr-overview`,
`sr-records`, `sr-dialog`, `sr-toast`, `sr-settings`, `content`, `consistency`, `motion`,
`pointer`, `hover`, `media`, `orientation`. Use VoiceOver (macOS and iOS) and NVDA. Each step says
what you should hear; anything else is a finding.

## Check

```bash
bun run test            # rules, bench logic, ACR coverage
bun run bench:a11y      # all checks, signed in and signed out
bun run bench:mobile
```

No overlays. An "accessibility widget" fixes nothing and breaks assistive technology.
