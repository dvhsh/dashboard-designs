---
name: dashboard-design
description: Use when building or reviewing any page, component or style in a dashboard-designs app - spacing, type sizes, corner radius, shadows, elevation, colours, loading states - or when a page looks off, uneven or generic. Stage 3 of the dashboard-designs flow, after dashboard-stack. Triggers on "design rules", "make it look good", "spacing", "padding", "border radius", "shadows", "elevation", "colours", "theme", "dark mode", "skeleton", "loading state", "spinner".
---

# Dashboard design rules

Every value comes from `src/app/theme.css`. The architecture tests (`tests/architecture/rules/design.ts`) fail any class or colour in `src/` that steps off it. Never add an allowlist entry for a design rule: use a token, or add one to `theme.css`.

The whole system is the golden ratio, φ = 1.618.

## 1. Spacing: 4px grid, φ steps

Each step is the previous ×φ, rounded to the nearest 4. Tailwind's default scale is removed; only these exist for `p-*`, `m-*`, `gap-*`, `space-*`, `inset-*`, `top/right/bottom/left-*`, `w-*`, `h-*`, `size-*`.

| Class step | 0 | px | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|---|
| px | 0 | 1 | 4 | 8 | 12 | 16 | 28 | 44 | 72 | 116 |

Use: `gap-1`/`gap-2` inside a control, `gap-3`/`gap-4` between related items, `gap-5` between groups, `p-5` page gutter, `gap-6`+ between sections. Widths use fractions (`w-1/2`), `full`, `screen`, `fit` or `max-w-*`.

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
// wrong: inner corner bulges past the outer curve
<Card><img className="rounded-5" /></Card>
// right: 28 - 16 = 12px, computed
<Card><img className="concentric" /></Card>
```

`frame` (used by `Card`) sets outer 28px and padding 16px. Outside a frame, `concentric` falls back to 8px. Radius classes (`rounded-*`) are allowed only in `src/components/ui/` and `src/components/shared/`; feature code gets corners from those surfaces, `concentric`, `rounded-full` or `rounded-none` (`shadows` rule).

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

Only `shadow-1`, `shadow-2`, `shadow-3`, `shadow-none` are allowed; `shadow`, `shadow-lg`, `shadow-[...]` fail (`shadows`). Prefer the `surface-N` utility, which pairs the shadow with its colour.

## 6. 60:30:10 colour

| Role | Classes | Share of area |
|---|---|---|
| Dominant | `bg-dominant`, `text-dominant-fg`, `surface-*` | ~60% |
| Secondary | `bg-secondary`, `text-secondary-fg`, `text-muted-fg`, `border` | ~30% |
| Accent | `bg-accent`, `text-accent`, `text-accent-fg`, focus rings | ~10% |

Accent marks the one thing to act on or notice: the primary button, the focused field, the selected row, the change worth seeing. Two accent buttons side by side means one should be secondary. Status colours (`danger`, `warning`, `success`) sit outside the split and appear only for state. Light and dark use the same roles. Raw colours (`#fff`, `rgb()`, `oklch()`) anywhere in `src/` except `theme.css` and `src/constants/pwa.ts` fail (`raw-colors`).

## 7. Skeleton loaders

- Every route has a `loading.tsx` that renders `RouteSkeleton` or another `*Skeleton` from `src/components/shared/` (`loading-files`).
- Every `<Suspense>` has `fallback={<...Skeleton />}` (`skeletons`).
- A skeleton has the exact shape of what it replaces: same card, same row heights, same grid. Content arriving must not move anything.
- Build them from `<Skeleton className="h-4 w-1/3" />` blocks inside the real container (`CardSkeleton` is a `Card`).
- No spinners for content. `animate-spin` and `*spinner*` files are allowed only in `src/components/ui/` (button pending states).
- The shimmer stops under `prefers-reduced-motion`.

```tsx
<Suspense fallback={<CardSkeleton />}>
  <RevenueCard />
</Suspense>
```

## Building blocks

| File | Use |
|---|---|
| `src/app/theme.css` | every token; the only place to add one |
| `src/components/shared/surface.tsx` | `<Surface level={0..3}>` |
| `src/components/shared/card.tsx` | level-1 frame, concentric children |
| `src/components/shared/skeleton.tsx` | shimmer block |
| `src/components/shared/card-skeleton.tsx` | a Card-shaped skeleton |
| `src/components/shared/route-skeleton.tsx` | route loading state |
| `src/app/(dashboard)/overview/` | sample page using every rule |

## Adding a token

Edit `theme.css` only. A new spacing or radius value must be on the φ scale above; a new colour must belong to a role. Then use it by name.

## Check a page

```bash
bun run test tests/architecture
```

Then look at it in both colour schemes and with reduced motion on, and confirm the skeleton and the loaded page line up.
