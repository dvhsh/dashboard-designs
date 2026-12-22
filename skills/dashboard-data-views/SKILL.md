---
name: dashboard-data-views
description: Use when adding or reviewing a list, table, filter, sort, search box or pager in a dashboard-designs app - anything that shows many records - or when a filter is lost on reload, a link opens the wrong page, a table flashes empty between pages, digits jitter, or an empty table gives no way out. Stage 3 of the dashboard-designs flow. Triggers on "table", "data table", "list page", "pagination", "pager", "next page", "cursor", "offset", "sort", "filter", "search params", "query string", "empty state", "no results", "tabular-nums".
---

# Dashboard data views

A list holds up at 10 rows and at 100,000. The URL carries search, filters, sort and page, so a link or a reload opens the same view. The server returns one page. TanStack Query caches each page, so a page already seen comes back instantly, and the old rows stay on screen while the next page loads. Numbers line up. An empty table says why it is empty. `tests/architecture/rules/data-views.ts` fails the mistakes a static check can see. Never add an allowlist entry for a data-view rule.

| File | Use |
|---|---|
| `src/constants/data-views.ts` | `PAGE_SIZE` (25), `PAGE_SIZES` (25, 50, 100, 250), `MAX_PAGE_SIZE` (250), `PAGE_PARAMS` |
| `src/lib/data-views/paging.ts` | `parseListQuery`, `ListQuery`, `OffsetPage`, `CursorPage`, `encodeCursor`, `decodeCursor` |
| `src/lib/data-views/page-href.ts` | `pageHref(pathname, params, patch)`: one URL, other keys kept |
| `src/lib/data-views/page-window.ts` | `pageWindow(current, total)`: the numbered pager's pages and gaps |
| `src/components/shared/use-url-params.ts` | `useUrlParams()`: the only way list state is written to the URL |
| `src/components/ui/table.tsx` | table primitives; `stack` turns rows into labelled cards below 640px |
| `src/components/shared/data-table.tsx` | `DataTable`: columns, sort headers, empty and no-matches, busy, windowed body |
| `src/components/shared/virtual-table-body.tsx` | windowed rows for pages over 100 rows |
| `src/components/shared/offset-pager.tsx`, `cursor-pager.tsx` | the pagers |
| `src/components/shared/empty-message.tsx`, `table-skeleton.tsx` | empty message; table-shaped skeleton |
| `src/components/records/`, `src/app/[locale]/(dashboard)/records/` | the sample list |

## 1. The URL is the state

Search, filters, sort, page size and page live in the query string, never only in component state. Read them with `parseListQuery`, write them with `useUrlParams`.

```ts
const query = parseListQuery(params, { sorts: ["createdAt", "title", "amount"], defaultSort: "createdAt", defaultDir: "desc" });
```

- Bad values fall back to defaults: `?page=-1` is page 1, `?size=7` is 25, an unknown sort is the default sort. A stale or hand-edited link always opens a working page; the route never errors on params.
- Any filter, sort or size change deletes the page position: `set("sort", id, { reset: PAGE_PARAMS })`. Changing a filter never lands on page 7 of 2.
- A date filter is a pair of `YYYY-MM-DD` keys (`createdFrom`, `createdTo` on `/records`), written together with `setMany` from a controlled `DateRangePicker` (`dashboard-inputs`). `parseListQuery` drops a bad end on its own and a reversed pair whole. The range is UTC and the end day counts: a real tier queries `created_at >= from AND created_at < dayAfterIso(to)`.
- A search box writes after `SEARCH_DEBOUNCE_MS`. A new search pushes one history entry; refining it replaces that entry, so Back returns to the view before the search, not to each keystroke. Page, sort and filter changes `push`, so Back undoes them.
- The box follows the URL: Back, Forward and Clear filters change `q` from outside, and the box adopts the new value without writing (`RecordsTable` keeps a ref of the last value it wrote or adopted).
- A page past the end comes back clamped; the list replaces `?page=` with the page the server returned, so the URL and the cache key agree.
- Lists scroll in place: pass `scroll: false` for writes that should not jump to the top.
- Building `?…` by hand for `router.push`/`replace`, or navigating with `new URLSearchParams(` outside `use-url-params.ts` and `src/lib/data-views/`, fails `url-writes`.

## 2. One page from the server, cached

Each list has a GET route, a query key and a fetch, like `/api/activity` (`dashboard-performance`):

1. **Route** `src/app/api/<list>/route.ts`: `parseListQuery(new URL(request.url).searchParams, OPTIONS)`, read one page with `request.signal`, 499 when cancelled, `Cache-Control: no-store`.
2. **Key** in `src/lib/query/keys.ts`, built from the parsed query, so `?page=1` and no page share one cache entry.
3. **Fetch** in `src/lib/query/<list>.ts` with the query string written without defaults (`recordsSearch`), passing `signal`.
4. **Server prefetch**: a server component parses `searchParams` the same way and wraps the client table in `<Prefetched>`, so the first paint is complete.
5. **Client**: `useQuery({ queryKey, queryFn: ({ signal }) => fetch…(query, signal), placeholderData: keepPreviousData })`. A key change cancels the old request; the old rows stay until the new page lands, and `isPlaceholderData` is the busy flag.

Pagers warm the page under the pointer: `OffsetPager` takes `queryFor(page)` and prefetches it on hover, so the click shows from cache.

## 3. Offset or cursor

| Use | When | Returns |
|---|---|---|
| **Offset** (`?page=`) | the default; a total is cheap; users jump to page n | `OffsetPage { rows, total, page, size }`, `OffsetPager` |
| **Cursor** (`?cursor=`/`?before=`) | large or append-heavy tables, feeds, logs; no total needed; deep pages must stay fast | `CursorPage { rows, nextCursor, prevCursor }`, `CursorPager` |

A page past the end is clamped to the last page. Keyset order is the sort value then the id, in the same direction, so ties never skip or repeat a row. A bad cursor reads the first page.

### Reading the page

`Repo` answers both, in the shapes the pagers take. The same call works on Postgres, D1 and MongoDB (`dashboard-stack`):

```ts
const invoices = scopedRepo(await getDb(), invoiceCollection, orgId); // or db.repo(collection) for data with no workspace
const options = {
  where: { status: "open" },
  search: { text: query.q, fields: ["number", "customer"] as const },
  range: { createdAt: { gte: query.createdFrom, lt: query.createdTo && dayAfterIso(query.createdTo) } },
  sortBy: query.sort as "createdAt" | "amount", // parseListQuery allowed only the listed sorts
  order: query.dir,
  limit: query.size,
};
await invoices.findPage({ ...options, page: query.page });                             // OffsetPage
await invoices.findCursorPage({ ...options, after: query.cursor, before: query.before }); // CursorPage
```

- Declare a sort index for each field a big list sorts by: `defineCollection("invoices", [{ fields: ["amount"], sort: true }])`. Without one, every page sorts all the matching rows.
- Numbers sort as numbers. Null and missing come first when ascending. Keep a field to one type: the databases order mixed types differently.
- Search is "contains", ignoring case (on D1, only for ASCII letters). It reads every row the other filters leave, so narrow big tables with `where` or `range` first.
- `findPage` counts on every call, which reads every matching row (D1 bills for each one). When the total is slow or nobody needs it, use `findCursorPage`.
- `findMany` is for work through all rows by id, not for list pages.
- Something these cannot express (a join, a sum, full-text search) is a new `Repo` method: add it to `src/lib/db/types.ts` and `adapter.ts`, with cases in `tests/_helpers/db-contract.ts`. Only the adapter may import a driver (`db-driver-isolation`).

## 4. Tables

```tsx
const COLUMNS: Column<Invoice>[] = [
  { id: "number", header: "Invoice", cell: (r) => r.number, sortable: true, mobile: "primary" },
  { id: "customer", header: "Customer", cell: (r) => r.customer, mobile: "hide" },
  { id: "amount", header: "Amount", cell: (r) => money.format(r.amount), numeric: true, sortable: true },
];

<DataTable sort={query.sort} dir={query.dir} columns={COLUMNS} rows={data.rows} getRowKey={(r) => r.id} caption="Invoices"
  empty="No invoices yet" filterKeys={["q", "status"]} busy={isPlaceholderData} />
```

- `numeric` sets `tabular-nums` and end alignment: every number, amount, count and date column that is compared down the page.
- `sortable` headers are buttons that write `sort`/`dir` and set `aria-sort`. Pass `sort` and `dir` from the parsed query, so the default sort shows as active and an invalid `?sort=` shows what the server actually sorted by.
- `caption` names the table for screen readers.
- On phones each row is a card; every cell shows its column label. A header that is not a plain string (an icon, an `sr-only` span, a translated call) needs `label`, or it fails `table-labels`.
- Above `LAYOUT_ROW_LIMIT` (100) rows, as on a 250-row page, the body is windowed inside a scroll box with a sticky header. Set its height with `scrollClassName`.
- `<table>`, `<tr>`, `<td>` and the rest outside `src/components/ui/` and the virtual body fail `raw-tables`. Use `DataTable`.

## 5. Empty, no matches, loading

- **Nothing exists yet** (`empty`): say what is missing and, when the user can make one, give the action ("No invoices yet" + "New invoice").
- **Filters match nothing** (`noMatches`): shown whenever a `filterKeys` param is set. The default is "No matches" with **Clear filters**, which deletes the filters and the page position and keeps sort and size.
- **First load**: `TableSkeleton` with the page size's rows inside the real card (`dashboard-design`). **Later pages**: never a skeleton; the old rows dim and the table is `aria-busy` until the new page lands.
- **Failure**: a `role="alert"` line above the table; the last good rows stay.

## Check a page

```bash
bun run test tests/architecture
```

Then open the list, sort, search, change page and size, reload, and paste the URL in a new tab: the same view opens. Go back a page: it shows at once, from cache. Filter to nothing and clear it. Look at it below 640px.

## CSV export and import

`src/lib/csv/` works for any list:

- `toCsv` and `csvStream` write RFC 4180 with CRLF line ends and a UTF-8 BOM, so Excel reads the encoding. A cell starting with `=`, `+`, `-`, `@`, a tab or a CR gets a leading `'`, so no spreadsheet runs it as a formula. Plain negative numbers stay numbers.
- `parseCsv` reads quoted cells, either line end and a BOM. Each row keeps the file line it starts on. An unclosed quote, or more than `maxRows` (5,000), throws `CsvError` with its line.
- `checkRows(parsed, zodObject)` matches headers whatever their case and spacing, and names missing or doubled columns. It returns the good rows and every bad one as `{ line, field, message }`.

**Export.** A GET route reads the list's own query (`parseListQuery`) and walks every page through the keyset reader, up to 10,000 rows. It streams with `content-disposition: attachment` and `no-store`. Its headers are the field names, so a file imports back. Link to it with a plain `<a download href={"/api/<list>/export?" + search}>`. `/records` is the worked example.

**Import.**
- The browser parses and checks the file first, and shows the counts, a preview and each problem by line. Nothing is written yet.
- **Import N rows** sends only the good rows. The server action checks every row again with the same schema (`src/lib/sample/record-schema.ts`).
- The import is all or nothing, and capped (2,000 rows). A file is at most 1 MB, within the server action's body limit.
- Imported text is kept as text: a formula-looking title stays a string, and the writer's guard `'` is dropped on the way in, so an export imports back unchanged.
- Schema messages are keys (`errors.csv*`), never zod's English. Amounts are checked as text, and dates must be ISO.
- For real data, put the import action behind auth (`action()` in the data tier), rate-limit it, and set `serverActions.bodySizeLimit` explicitly.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
