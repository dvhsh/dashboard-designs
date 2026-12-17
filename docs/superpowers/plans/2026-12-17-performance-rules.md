# Performance Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the `dashboard-performance` skill: nine performance patterns as template code, a sample on the overview page, and architecture checks.

**Architecture:** TanStack Query is the client cache (`QueryProvider` in the root layout, server prefetch + `HydrationBoundary`). Small shared components wrap the patterns (`Img`, `PrefetchLink`, `VirtualList`, `useDebouncedValue`); `Press` gains opt-in pointer-down activation. Checks live in `tests/architecture/rules/performance.ts`, reusing `strings`/`classes`/`code`/`violation` from `design.ts`.

**Tech Stack:** Next.js 16 (Cache Components), React 19, `@tanstack/react-query`, `@tanstack/react-virtual`, `next/image`, `next/font`, vitest jsdom.

**Spec:** `docs/superpowers/specs/2026-12-17-performance-rules-design.md`

## Global Constraints

- Arrow functions only; file header + JSDoc on every file; tests in `tests/` mirroring `src/`; no tests for markup or styling alone.
- New deps only `@tanstack/react-query`, `@tanstack/react-virtual`; add both rows to `references/dependencies.md` (the arch `dependencies` rule reads it).
- Constants in `src/constants/performance.ts`: `SEARCH_DEBOUNCE_MS = 250`, `QUERY_STALE_MS = 30_000`, `SEARCH_RESULT_LIMIT = 500`, `VIRTUAL_ROW_ESTIMATE = 44` (px, spacing-6). Virtualize above `LAYOUT_ROW_LIMIT` (100, from motion.ts).
- One component per file; no raw `<button>` outside `ui/` (use `Press`); catch blocks carry a comment.
- Format `theme.css` with the plugin-root biome. Never run biome `--unsafe`.
- Gates run sequentially via the scratch harness (`sync.sh` with absolute path, `gate.sh`). No Cloudflare deploys.

## Review Focus

1. Fast typing: responses for "ab" arriving after "abc" must never render; the earlier request is aborted. (Task 3 test `stale responses never render`.)
2. Optimistic mutation that fails: the row comes back in its old place and an error shows. (Task 4 test `rolls back on error`.)
3. Search with zero results or an aborted request: no thrown error, no console error; empty state renders. (Task 3 test `abort is not an error`.)
4. Pointer-down activation used by keyboard: Enter/Space still fire exactly once, and a pointer press does not fire twice (pointerdown + click). (Task 6 test `fires once per activation`.)
5. Server/browser `QueryClient`: the server makes a new client per request; the browser reuses one. (Task 1 test `one client per request on the server`.)

---

### Task 1: Query provider, constants, dependencies

**Files:**
- Create: `templates/stack/src/constants/performance.ts`, `templates/stack/src/lib/query/query-client.ts`, `templates/stack/src/components/shared/query-provider.tsx`
- Modify: root layout wiring in `skills/dashboard-stack/SKILL.md` step 7 (and the e2e layouts), `references/dependencies.md`, `skills/dashboard-stack/SKILL.md` `bun add` line
- Test: `templates/stack/tests/lib/query/query-client.test.ts`

**Interfaces:**
- Produces: `makeQueryClient(): QueryClient` (defaults `staleTime: QUERY_STALE_MS`, `retry: 1`, `refetchOnWindowFocus: true`); `getQueryClient(): QueryClient` (new each call when `typeof window === "undefined"`, singleton in browser); `<QueryProvider>{children}</QueryProvider>` client component.

- [ ] Step 1: test `one client per request on the server` (stub `window` undefined: two calls return different instances; with window: same instance) and `defaults` (`getDefaultOptions().queries.staleTime === 30_000`).
- [ ] Step 2: run `bun run test tests/lib/query` → FAIL (module missing).
- [ ] Step 3: implement; `bun add @tanstack/react-query @tanstack/react-virtual` in e2e apps; wire `QueryProvider` inside `MotionProvider` in layouts and SKILL step 7.
- [ ] Step 4: run → PASS.
- [ ] Step 5: commit `feat(perf): query provider and constants`.

### Task 2: Cached data first

**Files:**
- Create: `templates/stack/src/lib/query/keys.ts`, `templates/stack/src/lib/query/prefetch.tsx`
- Test: `templates/stack/tests/lib/query/keys.test.ts`

**Interfaces:**
- Consumes: `getQueryClient`.
- Produces: `queryKeys = { activity: () => ["activity"] as const, search: (q: string) => ["search", q] as const }`; `<Prefetched queries={FetchQueryOptions[]}>{children}</Prefetched>` async server component: `await Promise.all(prefetchQuery)`, renders `<HydrationBoundary state={dehydrate(client)}>`.

- [ ] Step 1: test `search keys differ by trimmed lowercase query` (`queryKeys.search(" AB ")` equals `queryKeys.search("ab")`).
- [ ] Step 2: run → FAIL. Step 3: implement (normalize in `search`). Step 4: run → PASS.
- [ ] Step 5: commit `feat(perf): query keys and server prefetch`.

### Task 3: Debounced, cancellable search

**Files:**
- Create: `templates/stack/src/utils/use-debounced-value.ts`, `templates/stack/src/app/api/search/route.ts`, `templates/stack/src/lib/sample/search-data.ts`, `templates/stack/src/components/shared/search-box.tsx`
- Test: `templates/stack/tests/utils/use-debounced-value.test.tsx`, `templates/stack/tests/app/api/search/route.test.ts`, `templates/stack/tests/components/shared/search-box.test.tsx`, `templates/stack/tests/lib/sample/search-data.test.ts`

**Interfaces:**
- Produces: `useDebouncedValue<T>(value: T, ms = SEARCH_DEBOUNCE_MS): T`; `GET /api/search?q=` → `{ items: { id: string; title: string }[] }`, max `SEARCH_RESULT_LIMIT`; `searchSample(q: string, signal: AbortSignal): { id; title }[]` (throws `signal.reason` if aborted); `fetchSearch(q, signal)`; `<SearchBox />` renders results through `VirtualList` (Task 5) — until Task 5 lands, a plain list.

Ruling for the stack tier (no DB): the route passes `request.signal` to `searchSample`; data tiers pass it to their driver (documented in SKILL.md).

- [ ] Step 1: tests: `debounces to the last value after 250 ms` (fake timers); `route caps at 500 and honours abort` (aborted signal → 499 response, no body); `stale responses never render` (type "ab" then "abc" with mocked fetch resolving "ab" last → only "abc" results show, first fetch's signal `aborted === true`); `abort is not an error` (no `console.error`, empty state text "No results").
- [ ] Step 2: run → FAIL. Step 3: implement (`useQuery({ queryKey: queryKeys.search(q), queryFn: ({ signal }) => fetchSearch(q, signal), enabled: q.length > 0, placeholderData: keepPreviousData })`). Step 4: run → PASS.
- [ ] Step 5: commit `feat(perf): debounced cancellable search`.

### Task 4: Optimistic activity

**Files:**
- Modify: `templates/stack/src/app/(dashboard)/overview/activity.tsx` (read via `useQuery(queryKeys.activity())`, remove via `useMutation`)
- Create: `templates/stack/src/lib/query/optimistic.ts`
- Test: `templates/stack/tests/lib/query/optimistic.test.ts`

**Interfaces:**
- Produces: `optimisticRemove<T>(client: QueryClient, key: QueryKey, match: (row: T) => boolean): Promise<{ previous: T[] | undefined }>` (cancels queries for key, snapshots, sets filtered); `restore(client, key, previous)`.

- [ ] Step 1: tests `removes immediately` and `rolls back on error` (mutation rejects → rows equal snapshot, original order).
- [ ] Step 2: FAIL. Step 3: implement; activity keeps undo/swipe behaviour. Step 4: PASS.
- [ ] Step 5: commit `feat(perf): optimistic activity rows`.

### Task 5: Virtual list

**Files:**
- Create: `templates/stack/src/components/shared/virtual-list.tsx`; modify `search-box.tsx` to use it.
- Test: `templates/stack/tests/components/shared/virtual-list.test.tsx`

**Interfaces:**
- Produces: `<VirtualList items={T[]} getKey={(t) => string} renderItem={(t) => ReactNode} label: string />`; at or below `LAYOUT_ROW_LIMIT` renders every row as plain `li`; above, uses `useVirtualizer` with `estimateSize: () => VIRTUAL_ROW_ESTIMATE`, `overscan: 8`.

- [ ] Step 1: test `renders a window, not every row, above the limit` (500 items, stubbed element height → rendered `li` count < 100) and `renders all rows at or below the limit`.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit `feat(perf): virtual list`.

### Task 6: Prefetch link and pointer-down press

**Files:**
- Create: `templates/stack/src/components/shared/prefetch-link.tsx`
- Modify: `templates/stack/src/components/shared/motion/press.tsx`
- Test: `templates/stack/tests/components/shared/prefetch-link.test.tsx`, `templates/stack/tests/components/shared/motion/press.test.tsx`

**Interfaces:**
- Produces: `<PrefetchLink href query?: FetchQueryOptions {...LinkProps}>`: `prefetch={false}`; on first `pointerenter` or `touchstart` calls `router.prefetch(href)` and `queryClient.prefetchQuery(query)` once. `Press` gains `activateOn?: "click" | "pointerdown"` (default `"click"`); with `"pointerdown"`, `onClick` runs on primary-button pointerdown and the following click is swallowed; keyboard click (detail 0) still runs.

- [ ] Step 1: tests `prefetches once on hover or touch` and `fires once per activation` (pointerdown+click → 1 call; keyboard click → 1 call; right-button pointerdown → 0).
- [ ] Step 2: FAIL. Step 3: implement; TabIndicator and ThemeSwitch use `activateOn="pointerdown"`. Step 4: PASS. Step 5: commit `feat(perf): hover prefetch and pointer-down press`.

### Task 7: Images and fonts

**Files:**
- Create: `templates/stack/src/components/shared/img.tsx`, `templates/stack/src/app/fonts.ts`, `templates/stack/src/lib/images/cloudflare-loader.ts` (copied in for the d1/cloudflare tier only, per the cloudflare skill's file list)
- Modify: `templates/stack/next.config.ts` (`images: { formats: ["image/avif", "image/webp"] }`), `theme.css` (`--font-sans: var(--font-body)`), `skills/dashboard-stack/SKILL.md` (layout applies `fonts.className`; d1 sets `images.loader: "custom"`)
- Test: `templates/stack/tests/lib/images/cloudflare-loader.test.ts`

**Interfaces:**
- Produces: `<Img {...ImageProps}>` typed so `placeholder` defaults to `"blur"` and `fill` requires `sizes`; `body = Inter({ subsets: ["latin"], display: "swap", adjustFontFallback: true, preload: true, variable: "--font-body" })`; `cloudflareLoader({ src, width, quality }): string` → `/cdn-cgi/image/width=${width},quality=${quality ?? 75},format=auto/${src}`.

- [ ] Step 1: test `cloudflare loader url` (exact string for `{src:"/a.png",width:640}` and leading-slash handling).
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit `feat(perf): image and font setup`.

### Task 8: Architecture checks

**Files:**
- Create: `templates/stack/tests/architecture/rules/performance.ts`, plugin `tests/rules/performance.test.ts`
- Modify: `templates/stack/tests/architecture/architecture.test.ts`

**Interfaces:**
- Produces: `checkEffectFetch(root)` (`fetch(` inside a `useEffect(` body in `src/**/*.tsx`), `checkRawImg(root)` (`<img` outside `src/components/ui/`), `checkQuerySignal(root)` (`queryFn:` whose function text does not contain `signal`), `checkImgSizes(root)` (`<Img` with `fill` and no `sizes`), `checkFontLoading(root)` (`@font-face` in `src/**/*.css` or `fonts.googleapis.com` anywhere in `src/`). Rule names: `effect-fetch`, `raw-img`, `query-signal`, `img-sizes`, `font-loading`.

- [ ] Step 1: plugin tests: one passing fixture with all five patterns correct, one failing fixture per rule (exact counts).
- [ ] Step 2: FAIL. Step 3: implement; register in RULES as "effect fetch", "raw img", "query signal", "img sizes", "font loading". Step 4: PASS (`bun run check`). Step 5: commit `feat(perf): architecture checks`.

### Task 9: Skill, docs, gates

**Files:**
- Create: `skills/dashboard-performance/SKILL.md`
- Modify: `README.md`, `CHANGELOG.md`, `skills/dashboard-stack/SKILL.md` file list, overview `page.tsx` (`Prefetched` + `SearchBox` + a `PrefetchLink`)

- [ ] Step 1: write SKILL.md: one section per pattern (rule, example, check name), the data-tier signal rule, pointer-down when/when-not, "Check a page".
- [ ] Step 2: sync to all four e2e apps; run `gate.sh` sequentially for pg, mongo, pgcf, d1; pg `next build`; d1 OpenNext build. Expected: all pass.
- [ ] Step 3: `bun run check` in plugin root → PASS.
- [ ] Step 4: commit `docs(perf): dashboard-performance skill`.
