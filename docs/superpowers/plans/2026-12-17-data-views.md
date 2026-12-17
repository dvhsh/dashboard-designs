# Data Views Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `dashboard-data-views`: server-paged, URL-driven, cached tables with pagers, empty messages and checks, plus a `/records` sample in all four apps.

**Architecture:** URL is the source of truth (`useUrlParams`). A GET route (`/api/records`) parses the URL with `parseListQuery` and returns one page from `listRecords`. The page prefetches on the server and hydrates; the client `useQuery` keys on the parsed query with `keepPreviousData`. `DataTable` renders columns, sort headers, empty states and switches to `VirtualTableBody` above `LAYOUT_ROW_LIMIT`.

**Tech Stack:** Next 16, React 19, TanStack Query, `@tanstack/react-virtual`, zod, Vitest + jsdom, Biome.

**Spec:** `docs/superpowers/specs/2026-12-17-data-views-design.md`

## Global Constraints

- Arrow functions only; file header (`@file @author {{owner}} (@{{github}}) @created {{created}} @description @whererun`) and JSDoc on every export.
- Tests in `templates/stack/tests/` mirroring `src/`; no tests for markup or styling alone.
- No new dependencies.
- Tokens only (`dashboard-design` rules); motion from `dashboard-motion`.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, build; `next build` (pg) and OpenNext build (d1).
- No Cloudflare deploys. Never open `.env*` or credentials files.
- Scratch harness: `sync.sh`, `t.sh`, `gate.sh` in `/private/tmp/claude-501/s/612526560218/scratchpad` (see commands plan); format with `biome check --write` in e2e-pg and copy back restoring `{{owner}} (@{{github}})` and `{{created}}`.

## Review Focus

1. `?page=999` or `?page=-1` / `?size=7` / `?sort=evil`: clamps to a valid page, size from `PAGE_SIZES`, default sort; never 500. (Task 1, Task 2 tests)
2. Rows with equal sort values across a cursor boundary: no row skipped or duplicated. (Task 2 test)
3. Typing in search while on page 4: page resets to 1 and history gets one entry, not one per keystroke. (Task 3 test)
4. A slow page-3 response arriving after page-4: page 4 stays shown. (Task 5 test: aborted signal on key change)
5. Filters active with zero rows shows `noMatches` with "Clear filters", which keeps sort/size; no filters with zero rows shows `empty`. (Task 4 test)

---

### Task 1: Paging contract and page window

**Files:**
- Create: `templates/stack/src/constants/data-views.ts`, `src/lib/data-views/paging.ts`, `src/lib/data-views/page-window.ts`, `src/lib/data-views/page-href.ts`
- Test: `tests/lib/data-views/paging.test.ts`, `page-window.test.ts`, `page-href.test.ts`

**Interfaces:**
- Produces:
  - `PAGE_SIZE = 25`, `PAGE_SIZES = [25, 50, 100, 250] as const`, `MAX_PAGE_SIZE = 250`, `PAGE_PARAMS = ["page", "cursor", "before"] as const`
  - `type SortDir = "asc" | "desc"`; `type ListQuery = { q: string; sort: string; dir: SortDir; size: number; page: number; cursor?: string; before?: string }`
  - `type OffsetPage<T> = { rows: T[]; total: number; page: number; size: number }`; `type CursorPage<T> = { rows: T[]; nextCursor: string | null; prevCursor: string | null }`
  - `parseListQuery(params: URLSearchParams | Record<string, string | string[] | undefined>, opts: { sorts: readonly string[]; defaultSort: string; defaultDir?: SortDir }) => ListQuery`
  - `encodeCursor(c: { v: string | number; id: string }) => string`; `decodeCursor(s: string | undefined) => { v: string | number; id: string } | null`
  - `pageWindow(current: number, total: number) => (number | "gap")[]`
  - `pageHref(pathname: string, params: URLSearchParams, patch: Record<string, string | null>) => string`

- [ ] **Step 1: Write failing tests**
  - `parseListQuery({}, {sorts:["title","amount"], defaultSort:"title"})` → `{ q:"", sort:"title", dir:"asc", size:25, page:1 }`.
  - `page:"-1"`→1, `page:"abc"`→1, `size:"7"`→25, `size:"9999"`→25, `size:"250"`→250, `sort:"evil"`→`"title"`, `dir:"sideways"`→default, `q:"  Foo "`→`"Foo"`, array values take the first.
  - `decodeCursor(encodeCursor({v:5,id:"a"}))` round trips; `decodeCursor("%%%")` and `decodeCursor(undefined)` → `null`.
  - `pageWindow(1,1)` → `[1]`; `pageWindow(5,10)` → `[1,"gap",4,5,6,"gap",10]`; `pageWindow(2,4)` → `[1,2,3,4]`.
  - `pageHref("/records", new URLSearchParams("q=a&page=3"), {page:"4"})` → `"/records?q=a&page=4"`; patch `{page:null}` on only `page` → `"/records"`.
- [ ] **Step 2: Run** `t.sh "data-views" "tests/lib/data-views"` — Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** with zod `safeParse` per field (invalid → default). Cursor is base64url JSON.
- [ ] **Step 4: Run** same — Expected: PASS.
- [ ] **Step 5: Commit** `feat(stack): paging contract, page window, page href`

### Task 2: Sample records and the route

**Files:**
- Create: `src/lib/sample/records-data.ts`, `src/app/api/records/route.ts`, `src/lib/query/records.ts`
- Modify: `src/lib/query/keys.ts` (add `records`)
- Test: `tests/lib/sample/records-data.test.ts`, `tests/app/api/records/route.test.ts`, `tests/lib/query/keys.test.ts` (extend if exists)

**Interfaces:**
- Consumes: Task 1 types and `parseListQuery`, `encodeCursor`, `decodeCursor`.
- Produces:
  - `type SampleRecord = { id: string; title: string; kind: string; amount: number; createdAt: string }`; `RECORD_SORTS = ["createdAt","title","amount"] as const`, default `createdAt` desc.
  - `listRecords(q: ListQuery, signal: AbortSignal) => OffsetPage<SampleRecord>`
  - `listRecordsByCursor(q: ListQuery, signal: AbortSignal) => CursorPage<SampleRecord>`
  - `queryKeys.records(q: ListQuery)` → `["records", q.q.toLowerCase(), q.sort, q.dir, q.size, q.page]`
  - `fetchRecords(q: ListQuery, signal: AbortSignal) => Promise<OffsetPage<SampleRecord>>`; `recordsSearch(q: ListQuery) => string` (canonical query string, omits defaults).

- [ ] **Step 1: Write failing tests**
  - 2,000 rows; `amount` repeats (e.g. `i % 50`) so equal sort values exist.
  - `listRecords` page 1 size 25 → 25 rows, `total` 2000; `page: 999` → clamped to last page (80) with rows; `q:"invoice"` filters by title case-insensitively and `total` reflects it; aborted signal throws.
  - Sort `amount asc` is stable on ties by `id`.
  - Cursor: walking `nextCursor` from the first page to the end with `sort:"amount"` visits all 2,000 ids exactly once; `before` from page 2 returns page 1's rows; bad cursor → first page.
  - Route: GET `/api/records?size=7&page=x` → 200 with `page:1,size:25`; aborted request → 499; `Cache-Control: no-store`.
  - `queryKeys.records(parseListQuery({}))` equals `queryKeys.records(parseListQuery({page:"1"}))`.
- [ ] **Step 2: Run** `t.sh "records" "tests/lib/sample tests/app/api/records tests/lib/query"` — Expected: FAIL.
- [ ] **Step 3: Implement.** Route mirrors `/api/command-search` (abort → 499). Invalid params fall back to defaults, never an error.
- [ ] **Step 4: Run** same — Expected: PASS.
- [ ] **Step 5: Commit** `feat(stack): sample records, records route and query`

### Task 3: `useUrlParams`

**Files:**
- Create: `src/components/shared/use-url-params.ts`
- Test: `tests/components/shared/use-url-params.test.tsx`

**Interfaces:**
- Consumes: `PAGE_PARAMS`, `pageHref`.
- Produces: `useUrlParams() => { params: ReadonlyURLSearchParams; set(key, value: string | null, opts?): void; setMany(entries: Record<string, string | null>, opts?): void }`, `opts = { reset?: readonly string[]; mode?: "push" | "replace"; scroll?: boolean }`.

- [ ] **Step 1: Write failing tests** (mock `next/navigation`): keeps unrelated keys; `""`/`null` deletes; `reset: PAGE_PARAMS` drops `page`, `cursor`, `before`; `mode:"replace"` calls `router.replace` not `push`; `scroll:false` passes `{ scroll: false }`; empty result navigates to bare pathname.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** via `pageHref`.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(stack): useUrlParams`

### Task 4: Table primitive, DataTable, virtual body, empty message

**Files:**
- Create: `src/components/ui/table.tsx`, `src/components/shared/data-table.tsx`, `src/components/shared/virtual-table-body.tsx`, `src/components/shared/empty-message.tsx`, `src/components/shared/table-skeleton.tsx`
- Test: `tests/components/shared/data-table.test.tsx`

**Interfaces:**
- Consumes: `useUrlParams`, `PAGE_PARAMS`, motion `EmptyState({ empty, fallback, children })`, `LAYOUT_ROW_LIMIT`, `VIRTUAL_ROW_ESTIMATE`, `VIRTUAL_OVERSCAN`.
- Produces:
  - `type Column<T> = { id: string; header: ReactNode; cell: (row: T) => ReactNode; label?: string; numeric?: boolean; sortable?: boolean; mobile?: "primary" | "hide" }`
  - `DataTable<T>({ columns, rows, getRowKey, caption, empty, noMatches?, filterKeys = ["q"], busy?, scrollClassName? })`
  - `EmptyMessage({ title, body?, action? })`; `TableSkeleton({ rows, columns })`; `VirtualTableBody({ count, scrollRef, colSpan, renderRow })`.

- [ ] **Step 1: Write failing tests** (behaviour only):
  - Sortable header click on unsorted column writes `sort=<id>&dir=asc` and resets page params; clicking the active asc column writes `dir=desc`; header has `aria-sort`.
  - Zero rows, no filter params → shows `empty`; zero rows with `q=x` → shows `noMatches` default with "Clear filters"; clicking it deletes `q` and `page` but keeps `sort`, `dir`, `size`.
  - `busy` sets `aria-busy="true"` on the table and keeps rows rendered.
  - 250 rows renders fewer than 250 `<tr>` in the body (virtual); 25 rows renders 25.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.** `numeric` adds `tabular-nums text-end`. Stacked layout below 640px with `data-label` from `label ?? header` string. Virtual path wraps in a scroll box with sticky header.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(stack): DataTable, table primitive, virtual body, empty message`

### Task 5: Pagers and the `/records` page

**Files:**
- Create: `src/components/shared/offset-pager.tsx`, `src/components/shared/cursor-pager.tsx`, `src/app/(dashboard)/records/page.tsx`, `records-table.tsx`, `loading.tsx`
- Modify: `src/constants/nav.ts` (add `{ href: "/records", label: "Records" }`)
- Test: `tests/components/shared/offset-pager.test.tsx`, `tests/app/records/records-table.test.tsx`

**Interfaces:**
- Consumes: everything above; `getQueryClient`, `HydrationBoundary`, `useDebouncedValue`, `SEARCH_DEBOUNCE_MS`.
- Produces: `OffsetPager({ page, total, size })`, `CursorPager({ nextCursor, prevCursor })` (read pathname/params themselves; links via `pageHref`; pointer enter `prefetchQuery` for offset pages).

- [ ] **Step 1: Write failing tests**
  - Pager: `total 100, size 25, page 2` with `q=a` → links carry `q=a`; page 1 link omits `page`; one page → renders nothing.
  - Records table: typing "inv" on `?page=4` results in one `router.replace` with `q=inv` and no `page` after the debounce; changing the key aborts the previous request's `signal` (spy on fetch); while the next page loads old rows stay and the table is `aria-busy`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.** `page.tsx` awaits `searchParams`, `parseListQuery`, `prefetchQuery`, renders `HydrationBoundary`; calls `connection()` like `/api/activity`. Columns: title (primary), kind (`mobile:"hide"`), amount (numeric, sortable), created (sortable). Page-size select via `ui/` input primitive or buttons.
- [ ] **Step 4: Run** — Expected: PASS; `checkNavRoutes` passes.
- [ ] **Step 5: Commit** `feat(stack): pagers and records sample page`

### Task 6: Architecture checks

**Files:**
- Create: `templates/stack/tests/architecture/rules/data-views.ts`
- Modify: `templates/stack/tests/architecture/architecture.test.ts`
- Test: `tests/rules/data-views.test.ts` (plugin root, like `tests/rules/commands.test.ts`)

**Interfaces:**
- Produces: `checkTableLabels(root) => Violation[]`, `checkRawTables(root) => Violation[]`, `checkUrlWrites(root) => Violation[]`.

- [ ] **Step 1: Write failing tests** with fixture files: `header: <span>` without `label` fails, with `label: "Amount"` passes, `header: "Amount"` passes; `<table>` in `src/app/x/page.tsx` fails, in `src/components/ui/table.tsx` passes, `<tr` in `virtual-table-body.tsx` passes; ``router.push(`/x?page=${p}`)`` fails, `router.push("/x")` passes, `new URLSearchParams(` in `use-url-params.ts` and `src/lib/data-views/` passes elsewhere fails when the file also calls `router.`; comments ignored.
- [ ] **Step 2: Run** `bun test tests/rules/data-views.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** using `read`, `sourceFiles`, `stripComments` from `./files`; register in `architecture.test.ts`.
- [ ] **Step 4: Run** plugin test and `t.sh "architecture" "tests/architecture"` — Expected: PASS, template itself clean.
- [ ] **Step 5: Commit** `feat(stack): data-views architecture checks`

### Task 7: Skill, docs, four-app gate

**Files:**
- Create: `skills/dashboard-data-views/SKILL.md`
- Modify: `skills/dashboard-stack/SKILL.md` (file list), `README.md`, `CHANGELOG.md`, `.claude-plugin/plugin.json`, spec `## Review` later

- [ ] **Step 1: Write SKILL.md:** when offset vs cursor; adding a list page (route + `parseListQuery` + query key + `DataTable`); Postgres (`LIMIT/OFFSET`, keyset `WHERE (amount, id) > ($1, $2)`), Mongo (`skip/limit`, `$or` keyset), D1 (same SQL) shapes; empty vs noMatches; `numeric`; checks list; "Check a page".
- [ ] **Step 2: Run** plugin check — Expected: all pass.
- [ ] **Step 3: Run** `gate.sh` for pg, mongo, pgcf, d1; `next build` pg; OpenNext build d1 — Expected: all green.
- [ ] **Step 4: Commit** `docs: dashboard-data-views skill`
