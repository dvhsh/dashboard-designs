# Performance rules: the third UI/UX skill

Approved by David 2026-12-17 ("yes approved, go ahead"). TanStack Query picked by David ("tanstack is like industry standard and i really like it").

## Intent

Generated dashboards feel instant: cached data shows before the network answers, actions land before the server confirms, lists of any length scroll smoothly, images and fonts never shift the layout. Same shape as design and motion: rules in a skill, code in the templates, a working sample, architecture checks where a static check can catch the mistake.

## Goals

- `skills/dashboard-performance/SKILL.md`: the nine patterns, when to use each, examples, how to check a page.
- Template code in `templates/stack/src/` for every pattern.
- A sample on the overview page: debounced, cancellable, virtualized search; optimistic activity rows; prefetching links.
- Architecture checks in `tests/architecture/rules/performance.ts`.

## Non-goals

- Bundle splitting, Lighthouse budgets, Core Web Vitals reporting: a later skill.
- TanStack devtools.

## Anti-goals

- A spinner or empty state where cached data could show.
- Old search responses overwriting newer ones.
- Layout shift from images or font swap.
- Optimistic UI that does not roll back on failure.

## Approaches (client cache)

- **TanStack Query (picked by David).** Industry standard; stale-while-revalidate, `signal`, dedupe, optimistic rollback built in. Cost: one dependency (~13 kB).
- In-house hook. Rejected: we would own refetch-on-focus, GC and retries.
- Server only (RSC + router cache + `useOptimistic`). Rejected: no cache within a page, search needs its own abort logic.

## The patterns

| Pattern | Template | Check |
|---|---|---|
| Optimistic updates | `useMutation` with `onMutate` (cancel queries, snapshot, set), `onError` (restore snapshot), `onSettled` (invalidate). Writes are server actions. | none |
| Cached data first | `QueryProvider` (`staleTime` from a constant, one `QueryClient` per request on the server, a singleton in the browser); server prefetch + `HydrationBoundary`; `placeholderData: keepPreviousData` for changing keys. Server reads use `"use cache"` + `cacheLife`. | `fetch(` inside `useEffect` fails |
| Image blur placeholders | `<Img>` over `next/image`; requires `placeholder="blur"` with a static import or `blurDataURL`. | raw `<img>` outside `ui/` fails |
| Debounce and cancel | `useDebouncedValue(value, SEARCH_DEBOUNCE_MS = 250)`; the query fn passes `signal` to `fetch`; the route handler passes `request.signal` to the driver call. | a `queryFn` that does not use `signal` fails |
| Virtualize long lists | `@tanstack/react-virtual`; `<VirtualList>` above `LAYOUT_ROW_LIMIT` (100). | none (too noisy statically) |
| Modern formats, right size | `images.formats: ["image/avif", "image/webp"]`; `<Img>` requires `sizes` when `fill`. d1 tier: a Cloudflare Images loader. | `<Img fill>` without `sizes` fails |
| Prefetch on hover/touch | `<PrefetchLink>`: `prefetch={false}` on mount, `router.prefetch` + optional `queryClient.prefetchQuery` on `onPointerEnter` and `onTouchStart`. | none |
| Fonts | `next/font` with `display: "swap"`, `adjustFontFallback` (size-matched fallback), preloaded, exposed as a CSS variable used by `theme.css`. | `@font-face` in `src/` and Google Fonts `<link>` fail |
| Pointer down | `Press` gains `activateOn="pointerdown"` for instant, reversible UI (tabs, toggles, menus); keyboard still activates on Enter/Space. Submits and destructive actions stay on click. | none |

## Constraints

- Arrow functions, file headers, JSDoc, tests in `tests/` mirroring `src/`, no tests for markup or styling alone.
- Dependencies added: `@tanstack/react-query`, `@tanstack/react-virtual`. Nothing else.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, build.
- No Cloudflare deploys.

## Calls made (Claude's)

- Debounce 250 ms; `staleTime` 30 s; search result cap 500 rows (enough to prove virtualization).
- `Press` pointer-down is opt-in, not default, so existing click semantics do not change.
- The virtualization check is left out; SKILL.md states the rule.

## Left to the builder

Query key shape, sample search data, Cloudflare loader URL format, exact check regexes.

## Verification

Plugin check; the four generated apps: typecheck, lint, tests, `next build` (pg) and OpenNext build (d1). One review at the end.

## Review (2026-12-17)

Built as planned, with these changes: `Prefetched` lives in `src/components/shared/`; `useDebouncedValue` next to its user in `shared/` (jsdom tests run only under `tests/components`); reads go through GET routes (`/api/activity`, `/api/search`) and writes through a server action, because Next runs server actions one at a time; the template gained `ui/input.tsx` and `ui/label.tsx` (raw form elements are allowed only in `ui/`); `VirtualList` splits out `WindowedList`; the Cloudflare image loader lives in the Cloudflare target, so pgcf gets it too. Builds caught two bugs that unit tests could not: `Prefetched` and `/api/activity` read time during prerender or were frozen at build, so both call `connection()`. The sample `getStats` stays plain: Cloudflare turns Cache Components off and `"use cache"` fails its build, so SKILL.md shows the directive for Coolify only.

Fixed after review, each with a test that failed first: pointer-down activation is mouse-only (a finger may be starting a scroll), and a click with no pointerdown before it still fires; the undo window keeps a row hidden until its write settles, so it no longer flashes back; a failed archive restores only its own rows; clearing the search clears its results; search announces its count and shows failures; the loader serves originals under `next dev`; `<Img>` blurs only when blur data exists (not SVG or GIF imports); the checks accept a forwarded query context and `fill={false}` and ignore comments; `getQueryClient` is request-scoped with React `cache()`; the archive alert clears on undo; a caller's scroll-box height replaces the default.

No deferred minors.
