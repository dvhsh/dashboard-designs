---
name: dashboard-design
description: Use when building or reviewing any page, component or style in a dashboard-designs app - spacing, type sizes, corner radius, shadows, elevation, colours, loading states - or when a page looks off, uneven or generic. Stage 3 of the dashboard-designs flow, after dashboard-stack. Triggers on "design rules", "make it look good", "spacing", "padding", "border radius", "shadows", "elevation", "colours", "theme", "dark mode", "skeleton", "loading state", "spinner".
---

# Dashboard design rules

Every value comes from `src/app/theme.css`. The architecture tests (`tests/architecture/rules/design.ts`) fail any class or colour in `src/` that steps off it. Never add an allowlist entry for a design rule: use a token, or add one to `theme.css`.

The whole system is the golden ratio, φ = 1.618.

## 1. Spacing: 4px grid, φ steps

Each step is the previous ×φ, rounded to the nearest 4. Only these steps are allowed for `p-*`, `m-*`, `gap-*`, `space-*`, `inset-*`, `top/right/bottom/left/start/end-*`, `basis-*`, `indent-*`, `border-spacing-*`, `w-*`, `h-*`, `size-*`, `max-w-*` (numeric). A 4px base unit still exists so shadcn primitives in `src/components/ui/` keep their own sizes (`h-9`); the check allows other steps only there.

| Class step | 0 | px | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|---|
| px | 0 | 1 | 4 | 8 | 12 | 16 | 28 | 44 | 72 | 116 |

Use: `gap-1`/`gap-2` inside a control, `gap-3`/`gap-4` between related items, `gap-5` between groups, `p-5` page gutter, `gap-6`+ between sections. Widths use fractions (`w-1/2`), `full`, `screen`, `fit` or named `max-w-*` (`max-w-3xl`). One line of text is `h-lh`.

```tsx
// wrong: off-scale and arbitrary          // right
<div className="p-6 gap-[10px] w-64" />    <div className="p-5 gap-3 w-1/3" />
```

Enforced by `spacing-scale` and `arbitrary-values`.

## 2. Type: √φ steps

| Class | xs | sm | base | lg | xl | 2xl | 3xl |
|---|---|---|---|---|---|---|---|
| px | 12 | 13 | 16 | 20 | 26 | 33 | 42 |

√φ = 1.272, so every second step is a φ step (16 → 26 → 42). Body `text-base`, labels `text-sm`, page title `text-xl`, hero numbers `text-2xl`/`text-3xl`. No `text-[15px]` (`arbitrary-values`).

## 3. Concentric border radius

A rounded box inside a rounded box keeps parallel corners: inner radius = outer radius − padding. Surfaces set `--radius-outer` and `--pad`; children take `concentric`.

| Token | `rounded-1` | `rounded-2` | `rounded-3` | `rounded-4` | `rounded-5` |
|---|---|---|---|---|---|
| px | 4 | 8 | 12 | 16 | 28 |

```tsx
// WRONG (and fails the check outside shared/): inner corner bulges past the outer curve
<Card><img className="rounded-5" /></Card>
// right: 28 - 16 = 12px, computed
<Card><img className="concentric" /></Card>
```

`frame` (used by `Card`) sets outer 28px and padding 16px. Only `frame` sets `--radius-outer` and `--pad`: outside a frame, including inside a plain `Surface`, `concentric` is 8px. A new padded container that holds rounded children should use `frame` or set both variables. `rounded-full` and `rounded-none` are allowed everywhere; every other `rounded-*` only in `src/components/ui/` and `src/components/shared/`, so feature code gets corners from shared surfaces or `concentric` (`shadows` rule). shadcn's `rounded-sm/md/lg/xl` map onto the scale for primitives.

## 4. Surface elevation

| Level | Utility | For | Light | Dark |
|---|---|---|---|---|
| 0 | `surface-0` | page | off-white, no shadow | darkest |
| 1 | `surface-1` | cards, panels | white, `shadow-1` | lighter |
| 2 | `surface-2` | menus, sticky bars | white, `shadow-2` | lighter still |
| 3 | `surface-3` | popovers, dialogs | white, `shadow-3` | lightest |

Use `<Surface level={n}>` or `<Card>` (level 1). In dark mode higher surfaces get lighter, because shadows barely show on dark backgrounds. Nothing sits more than one level above its parent except popovers and dialogs.

## 5. Three-layer depth

Every elevation shadow (`--shadow-1..3`) has exactly three layers:

1. **Ambient**: large blur, low alpha, spreads light.
2. **Contact**: small offset, tight blur, higher alpha, grounds the edge.
3. **Edge highlight**: `inset 0 1px 0 var(--highlight)`, a lit top edge.

Only `shadow-1`, `shadow-2`, `shadow-3`, `shadow-none` set depth; `shadow`, `shadow-lg`, `drop-shadow-*`, `inset-shadow-*`, `text-shadow-*` fail (`shadows`), and `shadow-[...]` fails `arbitrary-values`. A shadow colour from a role (`shadow-accent/20`) is fine. Prefer the `surface-N` utility, which pairs the shadow with its colour. shadcn's `shadow-xs/sm/md/lg` map onto the levels for primitives in `ui/`.

## 6. 60:30:10 colour

| Role | Classes | Share of area |
|---|---|---|
| Dominant | `bg-dominant`, `text-dominant-fg`, `surface-*` | ~60% |
| Secondary | `bg-secondary`, `text-secondary-fg`, `text-muted-fg`, `border` | ~30% |
| Accent | `bg-accent`, `text-accent`, `text-accent-fg`, focus rings | ~10% |

Accent marks the one thing to act on or notice: the primary button, the focused field, the selected row, the change worth seeing. Two accent buttons side by side means one should be secondary. Status colours (`danger` with `danger-fg` for text on it, `warning`, `success`) sit outside the split and appear only for state. Light and dark use the same roles: each colour is `light-dark(light, dark)`, following the system or the theme `ThemeSwitch` pins. Raw colours (`#fff`, `rgb()`, `oklch()`) anywhere in `src/` fail (`raw-colors`), except in `theme.css`, `src/constants/pwa.ts` (the manifest and offline page need literals: keep them equal to the light theme's page background and text) and `src/app/manifest.ts`. In-page anchors (`href="#add"`) are not colours.

## 7. Text and layout rules

| Rule | How | Checked by |
|---|---|---|
| Sentence case | Buttons, labels, headings and menus capitalise only the first word and names ("Save changes", not "Save Changes"). | `ui-case`: an English message of two or more words, every one capitalised, fails. Proper names go in `UI_CASE_ALLOW` (`tests/architecture/rules/ui-case.ts`) and are taken out of a message before it is judged. |
| Left-align long text | Paragraphs read from a straight left edge (the start edge in RTL). Centre only a short heading, a button or a one-line empty message. | `text-align`: `text-justify` anywhere, and `text-center` on a `prose` or `max-w-prose` block, fail. |
| Tight headlines, open body | `text-xl` and up set at most 1.25 times their size; `text-base` at least 1.4. Body text stays `font-normal`. | `theme.test.ts` and `thin-text` |
| Space above headings | A heading sits closer to what it introduces than to what came before. The MDX `Heading` uses `mt-5 mb-2`. Follow the same ratio in cards and forms. | by eye |
| Align on the baseline | A row that mixes text sizes (a big number with a small unit or label) uses `items-baseline`, not `items-center`. | by eye |
| Keep Delete away from Save | A destructive action never sits next to the everyday one. Put it on the opposite edge of the row, or in its own danger section behind a `Disclosure` (settings puts Delete account there), and confirm it (`DangerDialog`, `HoldToConfirm`). | by eye |
| Muted colour in dark mode | Dark accent and status colours have lower oklch chroma than the light ones, so they don't vibrate on a dark page. | `theme.test.ts` |

## 8. Skeleton loaders

- Every route has a `loading.tsx` that renders `RouteSkeleton` or another `*Skeleton` from `src/components/shared/` (`loading-files`).
- Every `<Suspense>` has `fallback={<...Skeleton />}` (`skeletons`).
- A skeleton is for the first load only. Data seen before shows from the query cache while it refetches, and a changing filter or search keeps the old rows on screen (`dashboard-performance`).
- A skeleton has the exact shape of what it replaces: same card, same row heights, same grid. Content arriving must not move anything.
- Build them from `<Skeleton className="h-lh w-1/3 text-sm" />` blocks inside the real container (`CardSkeleton` is a `Card`). `h-lh` at the text size of the line it replaces makes the heights match exactly.
- No spinners for content. `animate-spin` is allowed only in button components (a file named `*button*`) and `src/components/ui/`, for pending actions; `*spinner*` files only in `ui/`.
- The busy region (`RouteSkeleton`) has `aria-busy` and a visually hidden "Loading…"; skeleton blocks are `aria-hidden`.
- The shimmer stops under `prefers-reduced-motion` (the one global rule in `theme.css`). Content replacing a skeleton fades in with `FadeIn` or `Reveal` (`dashboard-motion`).

```tsx
<Suspense fallback={<CardSkeleton />}>
  <RevenueCard />
</Suspense>
```

## Building blocks

`Disclosure` (`src/components/shared/disclosure.tsx`) hides advanced or long content behind a summary line. It is a native `<details>`, so the keyboard, screen readers, find-in-page and no-JS all work. Never hide something a person needs to finish the task.


| File | Use |
|---|---|
| `src/app/theme.css` | every token; the only place to add one |
| `src/components/shared/surface.tsx` | `<Surface level={0..3}>` |
| `src/components/shared/card.tsx` | level-1 frame, concentric children |
| `src/components/shared/skeleton.tsx` | shimmer block |
| `src/components/shared/card-skeleton.tsx` | a Card-shaped skeleton |
| `src/components/shared/route-skeleton.tsx` | route loading state |
| `src/app/[locale]/(dashboard)/overview/` | sample page using every rule |

## Adding a token

Edit `theme.css` only. A new spacing or radius value must be on the φ scale above; a new colour must belong to a role. Then use it by name.

## Check a page

```bash
bun run test tests/architecture
```

Then look at it in both colour schemes and with reduced motion on, and confirm the skeleton and the loaded page line up.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
