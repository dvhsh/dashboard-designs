# Data views: tables, URL state, paging

Approved by David 2026-12-17 ("yes approved, go ahead"). Server paging picked by David ("the server for sure"); approach B, GET route + TanStack Query, picked by David ("caching is crucial here"). Second skill of `2026-12-17-skills-roadmap.md`.

## Intent

Every list in a generated dashboard holds up at 10 rows and at 100,000: the URL carries filter, sort and page, so a link reopens the same view; the server returns one page; pages already seen come back from the cache instantly; the old rows stay on screen while the next page loads; numbers line up; an empty table says why it is empty. Modelled on `cps-sh/dash` (`use-url-params.ts`, `data-table.tsx`, `offset-pager.tsx`, `cursor-pager.tsx`, `virtual-table-body.tsx`, `table-labels`), moved onto our tokens, arrow functions and query layer.

## Goals

- `skills/dashboard-data-views/SKILL.md`: when to use offset or cursor paging, how to add a list page, the query shapes for Postgres, Mongo and D1, how to check a page.
- Template code in `templates/stack/src/` for URL state, the table, pagers, empty states and the paging contract.
- A sample `/records` page: search, sort, offset paging over in-memory sample records.
- Architecture checks in `tests/architecture/rules/data-views.ts`.

## Non-goals

- Column resize, reorder, hide; saved views; inline cell editing.
- Row selection and bulk actions (`dashboard-feedback` owns confirm and undo).
- Client-side sort or paging of a full set.
- Phone layout beyond the stacked-card rows (`dashboard-mobile`).

## Anti-goals

- A filter, sort or page that lives only in component state (a reload or a shared link loses it).
- A skeleton or blank table while a new page loads when old rows could show.
- An old page response replacing a newer one.
- Changing a filter and landing on page 7 of a 2-page result.
- "No results" with no way out, or the same message for "nothing exists yet" and "nothing matches".
- Digits that jitter in width as values change.

## Approaches

- **GET route + TanStack Query, URL as source of truth (picked by David).** Server prefetch + `HydrationBoundary` for first paint; client query keyed on the URL params with `keepPreviousData` and `signal`. Cached pages return instantly; stale requests cancel; same pattern as activity and search.
- RSC page reads `searchParams`, pagers are links. Rejected: every page change is a server round trip, no cache, no cancel.
- Client loads the whole set and pages it. Rejected by David: server paging.

## Design

| Part | File | Behaviour |
|---|---|---|
| Limits | `src/constants/data-views.ts` | `PAGE_SIZE = 25`, `PAGE_SIZES = [25, 50, 100, 250]`, `MAX_PAGE_SIZE = 250`. Virtual rows reuse `VIRTUAL_ROW_ESTIMATE` and `VIRTUAL_OVERSCAN`. |
| Paging contract | `src/lib/data-views/paging.ts` | Types `ListQuery = { q; sort; dir: "asc"\|"desc"; size } & ({ page } \| { cursor?; before? })`, `OffsetPage<T> = { rows; total; page; size }`, `CursorPage<T> = { rows; nextCursor; prevCursor }`. `parseListQuery(searchParams, { sorts, defaultSort })`: zod-validated, unknown sort falls back to the default, size clamped to `MAX_PAGE_SIZE`, page ≥ 1. `encodeCursor` / `decodeCursor` (base64url JSON of `{ sortValue, id }`; a bad cursor is treated as the first page). |
| Sample data | `src/lib/sample/records-data.ts` | 2,000 `SampleRecord = { id; title; kind; amount; createdAt }`; `listRecords(query, signal)` returns `OffsetPage`; `listRecordsByCursor(query, signal)` returns `CursorPage` (keyset on `(sortValue, id)`). Sort by `title`, `amount`, `createdAt`; `q` matches title. A page past the end is clamped to the last page. |
| Route | `src/app/api/records/route.ts` | GET, `parseListQuery`, passes `request.signal`, 499 on abort, invalid params fall back to defaults (never an error), `no-store`. |
| Client query | `src/lib/query/records.ts`, `queryKeys.records(query)` | `fetchRecords(query, signal)`; `useQuery` with `placeholderData: keepPreviousData`. Key built from the parsed query so `?page=1` and no page share one entry. |
| URL state | `src/components/shared/use-url-params.ts` | Port of cps `useUrlParams`: `params`, `set`, `setMany`, `{ reset, mode, scroll }`; `null` / `""` deletes; unrelated keys kept. `PAGE_PARAMS = ["page", "cursor", "before"]`; filter and sort writes reset them. Search box writes with `mode: "replace"` after `SEARCH_DEBOUNCE_MS`. |
| Table primitive | `src/components/ui/table.tsx` | shadcn-shaped `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`; `stack` turns rows into cards below 640px with `data-label` captions. Tokens only. |
| Data table | `src/components/shared/data-table.tsx` | `Column<T> = { id; header; cell; label?; align?: "start"\|"end"; numeric?; sortable?; mobile?: "primary"\|"hide" }`. `numeric` sets `tabular-nums` and end alignment. Sortable headers are buttons writing `sort`/`dir` via `useUrlParams`, with `aria-sort`. Over `LAYOUT_ROW_LIMIT` rows the body is `VirtualTableBody`. `aria-busy` while a new page is placeholder data; old rows dim (`dashboard-motion` tokens), never blank. |
| Virtual body | `src/components/shared/virtual-table-body.tsx` | Port of cps: spacer rows, `measureElement`, `aria-rowindex`. |
| Pagers | `src/components/shared/offset-pager.tsx`, `cursor-pager.tsx` | Ports of cps on our `Press`/link styles. Offset: Prev, windowed numbers with ellipses, Next, "Page n of m"; nothing for one page. Cursor: Start, Prev, Next. Both carry every other param. Page links are `next/link` with hrefs from a pure `pageHref(pathname, params, patch)`; on pointer enter they `queryClient.prefetchQuery` that page. Window logic lives in `src/lib/data-views/page-window.ts` (pure, tested). |
| Empty message | `src/components/shared/empty-message.tsx` | `EmptyMessage = { title; body?; action? }`, rendered as the `fallback` of the existing motion `EmptyState`. `DataTable` gets `empty` (nothing exists) and `noMatches` (filters active), and `filterKeys` (default `["q"]`); filters are active when any `filterKeys` param is set. `noMatches` default offers "Clear filters": deletes `filterKeys` and `PAGE_PARAMS`, keeps `sort`, `dir`, `size`. |
| Sample page | `src/app/(dashboard)/records/` | `page.tsx` prefetches the parsed query on the server and hydrates; `records-table.tsx` client; `loading.tsx` with a table-shaped skeleton (`TableSkeleton` in `shared/`). Added to `NAV`. |

## Checks

- `checkTableLabels` (port of cps): a column whose `header` is JSX or a call needs `label`.
- `checkRawTables`: `<table`, `<thead`, `<tbody`, `<tr`, `<th`, `<td` outside `src/components/ui/` and `shared/virtual-table-body.tsx` fail; use `DataTable`.
- `checkUrlWrites`: `router.push(` / `router.replace(` with a `?` query string built by hand, and `new URLSearchParams(` used to navigate, outside `use-url-params.ts` and the pagers, fail.
- Unit tests: `parseListQuery` (defaults, clamping, unknown sort, bad page), cursor round trip and bad cursor, page window, sample paging (clamp past end, keyset stable under equal sort values), `useUrlParams` (keeps keys, resets page params, replace mode), route (bad params fall back, 499, shape), pager links carry params.

## Constraints

- Arrow functions, file headers, JSDoc, tests in `tests/` mirroring `src/`, no tests for markup or styling alone.
- No new dependencies (`@tanstack/react-virtual`, `@tanstack/react-query`, `zod` already present).
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, build.
- No Cloudflare deploys.

## Settled after the builder check (Claude's calls)

- **Name clash:** `shared/motion/empty-state.tsx` already exports `EmptyState` (cross-fade). The new component is `EmptyMessage` and feeds that wrapper's `fallback`; nothing existing is renamed.
- **Virtual body is reachable:** page sizes go to 250, so a 250-row page exceeds `LAYOUT_ROW_LIMIT` (100) and renders `VirtualTableBody` inside a scroll box with a sticky header. The scroll box height comes from the caller, as with `VirtualList`; no new height token.
- **Sample ships in all four apps**, like the overview sample, with `/records` in `NAV`.
- **Clear filters** resets the declared `filterKeys` and page params, not sort or size.
- **Pagers** use plain links built by `pageHref`; `checkUrlWrites` exempts `use-url-params.ts` and `src/lib/data-views/`.

## Calls made (Claude's)

- The sample uses offset paging (a total is cheap in memory and shows the numbered pager); cursor paging ships as tested functions plus `CursorPager`, and SKILL.md says when to switch (large or append-heavy tables, no total needed).
- Database query shapes for the tiers live in SKILL.md as examples, not template code, matching how `"use cache"` was handled.
- Clearing a filter or changing sort resets to page 1; changing page size also resets.
- Search box on a list writes the URL with `replace` so typing does not fill history; page, sort and filter changes `push`.

## Left to the builder

Exact column set of the sample, skeleton row count, check regexes, page window width (cps uses current ±1).

## Verification

Plugin check; the four generated apps: typecheck, lint, tests, `next build` (pg) and OpenNext build (d1). One review at the end.

## Review (2026-12-17)

Built as planned, with these changes: the records client table and its server prefetch live in `src/components/records/` (route files may not declare components); jsdom tests sit under `tests/components/` and the pager tests split per component (test mirror); `SampleRecord`, `RECORD_SORTS` and `RECORDS_LIST` live in `src/lib/query/records.ts` so the client never imports the 2,000-row sample; stacked cell captions use a `cell-label` utility in `theme.css`; an empty or no-matches list replaces the whole table through the motion `EmptyState`; `table-labels` matches `header:` anywhere on a line.

Fixed after review, each with a test that failed first: the search box follows the URL, so Clear filters, Back and Forward change it without the box writing its old text back; a new search pushes one history entry and refining it replaces that entry; `DataTable` takes the parsed `sort` and `dir`, so the default sort shows as active and its first click flips the right way; a page past the end rewrites `?page=` to the clamped page; pager links are labelled ("Previous page", "Page 3"); a cursor whose value has the wrong type for the sort reads the first page.

No deferred minors.
