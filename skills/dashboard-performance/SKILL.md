---
name: dashboard-performance
description: Use when building or reviewing how a dashboard-designs page loads, searches, lists, saves or links - data fetching, caching, optimistic updates, search inputs, long tables, images, fonts, links and buttons that should feel instant - or when a page feels slow, flickers to a spinner, jumps on load, or shows stale search results. Stage 3 of the dashboard-designs flow. Triggers on "performance", "slow", "fast", "instant", "cache", "stale", "optimistic", "TanStack", "react query", "useQuery", "debounce", "search", "virtualize", "long list", "image", "next/image", "blur", "avif", "webp", "font", "prefetch", "pointer down".
---

# Dashboard performance rules

The page should never wait when it doesn't have to: cached data shows before the network answers, actions land before the server confirms, and nothing on screen moves when images or fonts arrive. The client cache is TanStack Query (`@tanstack/react-query`), long lists use `@tanstack/react-virtual`, and `tests/architecture/rules/performance.ts` fails the mistakes a static check can see. Never add an allowlist entry for a performance rule.

| File | Use |
|---|---|
| `src/constants/performance.ts` | `QUERY_STALE_MS` (30 s), `SEARCH_DEBOUNCE_MS` (250), `SEARCH_RESULT_LIMIT` (500), `VIRTUAL_ROW_ESTIMATE` (44), `VIRTUAL_OVERSCAN` (8) |
| `src/lib/query/query-client.ts` | `makeQueryClient`, `getQueryClient` (new per server request, one in the browser) |
| `src/lib/query/keys.ts` | every query key |
| `src/lib/query/optimistic.ts` | `optimisticRemove`, `restore`, `removeFromPages` |
| `src/components/shared/query-provider.tsx` | `<QueryProvider>` in the root layout |
| `src/components/shared/prefetched.tsx` | `<Prefetched queries>`: server prefetch + `HydrationBoundary` |
| `src/components/shared/use-debounced-value.ts` | `useDebouncedValue(value, ms?)` |
| `src/components/shared/search-box.tsx` | sample debounced, cancellable, virtualized search |
| `src/components/shared/virtual-list.tsx` | `<VirtualList items getKey renderItem label>` |
| `src/components/shared/prefetch-link.tsx` | `<PrefetchLink href query?>` |
| `src/components/shared/img.tsx` | `<Img>`, the only image component |
| `src/app/fonts.ts` | the body font through `next/font` |
| `src/components/shared/motion/press.tsx` | `activateOn="pointerdown"` |

## 0. TanStack Query or not

The query cache earns its place when the browser reads the same data more than once: across navigations, under changing keys, beside a stream, or before and after a write. Where none of that happens, it is a second copy of what the server already rendered.

| The data | Use |
|---|---|
| A list, table or panel the user revisits, filters, pages or sorts | `useQuery`, prefetched with `<Prefetched>` |
| Search as you type, palette search | `useQuery` with `signal` and `keepPreviousData` |
| Live data (dashboard-streaming) | `useQuery` plus `useEventStream` into the same key |
| Data the next page reads first | `PrefetchLink` with `query` |
| Read once per render, the same in every client component: a heading, stat tiles, the signed-in user, settings values | a server component. No query, no key |
| Shared reads that rarely change (stats, counts) | a server component with `"use cache"` (Coolify) or KV (Cloudflare) |
| Forms that save settings, auth, invites | a server action with `useActionState`, then `router.refresh()`. No `useMutation`: no client cache holds that data |
| A value only one component cares about while it is open (a toggle, a draft) | `useState` |

Never mirror query data into `useState` or a context: read it from `useQuery` where it is used. Never put data in the cache that no client component reads.

## 1. Show cached data first

Read data with `useQuery`, never `fetch` in `useEffect` (`effect-fetch`; only `src/lib/streaming/` is exempt, and live data uses `useEventStream` from dashboard-streaming). A cached result renders at once and refetches behind it once older than 30 s; a refocused tab refetches too.

- **First paint:** prefetch on the server and hand the cache to the browser, so the page arrives with data and no request runs on mount:
  ```tsx
  <Suspense fallback={<CardSkeleton />}>
    <Prefetched queries={[{ queryKey: queryKeys.activity(), queryFn: listActivity }]}>
      <Activity />
    </Prefetched>
  </Suspense>
  ```
- **Changing keys** (filters, pages, search): `placeholderData: keepPreviousData` keeps the old rows on screen until the new ones land, instead of flashing a skeleton.
- **Server reads** that are the same for everyone are cached on the server. Coolify (Cache Components on):
  ```ts
  export const getStats = async () => {
    "use cache";
    cacheLife("minutes");
    return db.stats();
  };
  ```
  Cloudflare turns Cache Components off and the directive fails the build there: cache slow shared reads in KV (`getKv`) instead. The sample `getStats` is plain so the stack builds on both. Never cache per-user or auth data (`cache-scope`).
- **Reads go through GET routes**, writes through server actions: Next runs server actions one at a time, so a read action would queue behind every write.

## 2. Optimistic updates

Change the cache before the server answers; put it back if the server says no.

```tsx
const archive = useMutation({
  mutationFn: archiveEvent, // server action
  onMutate: (id: string) => optimisticRemove<Event>(client, key, (e) => e.id === id),
  onError: (_e, _id, removal) => restore(client, key, removal),
});
```

`optimisticRemove` cancels in-flight fetches of the key first, so an older response can't write the row back, and records each removed row with its position. `restore` puts back only that write's rows, so when one of several archives fails, the others stay gone. With an undo window, pass `mutateAsync` to `useUndoableRemoval`'s `onCommit`: the row stays hidden until the write settles instead of flashing back. Always tell the user when a write rolled back (`role="alert"`). Use optimistic updates for likely-to-succeed, reversible writes; payments and deletes without undo wait for the server.

### Every write that touches cached data is a `useMutation`, and updates the cache in place

A write whose data sits in the query cache goes through `useMutation`, never a bare `await fetch` or action call. Before writing one, list every query key that shows the changed data. Then change those entries with `setQueryData` / `setQueriesData` from what the write already knows. Do not fetch the list again to learn what you just did.

| The write | Cache effect |
|---|---|
| Removes or edits rows in a list the user is looking at | `onMutate` changes the key (`optimisticRemove`, or `setQueryData` for an edit), `onError` restores. No invalidate: the cache already holds the new state |
| The server answers with the saved or created row | `onSuccess` writes that row into each cached list or detail key with `setQueryData` |
| Delete in a paged list | `onSuccess` runs `removeFromPages`: the row leaves every cached page, totals drop, nothing is fetched. Pages are marked stale (`refetchType: "none"`), so each page loads again only the next time it is shown |
| Replaces data the client cannot rebuild (reset, bulk import, a server-side recalculation) | the exception: `invalidateQueries` on the affected prefix, then `router.refresh()` if a server component prefetched it. Say why in a comment |
| Data also searched elsewhere (palette, search box) | mark those prefixes stale with `refetchType: "none"`; a search reruns when its box is next used |

- Default to an in-place update. An invalidate that refetches is allowed only when the client cannot work out the new state, and the code says why next to it.
- When a refetch is unavoidable, scope it: the narrowest prefix, active queries only, and never `router.refresh()` for data the query cache already holds.
- Reads do not refetch what they already have either. Streamed keys set `staleTime: Infinity`: the stream and its poll catch up from a cursor, so a focus refetch would only download the whole list again. A changing key (a filter, a page, a search) loads that one key, not the rest.
- Some data has no in-place update: a sort or page boundary that moves after a delete, aggregates the server computes. Leave that key stale instead of refetching it at once.
- Keys come from `queryKeys` only. A write to data with no key there needs no mutation hook: see section 0.

Samples: `overview/activity.tsx` (optimistic archive, streamed key), `records/records-table.tsx` (delete across cached pages), `records/reset-records.tsx` (reset: the documented refetch).

## 3. Debounce search and cancel old requests

- `useDebouncedValue(text.trim())`: one request per 250 ms pause, not per keystroke.
- The query function passes its `signal` on: `queryFn: ({ signal }) => fetchSearch(q, signal)`. When the key changes, TanStack aborts the old request, so an old answer can never replace a newer one. An inline `queryFn` that ignores `signal` (and doesn't forward its context) fails `query-signal`. A function passed by name is not checked: make sure it takes the signal.
- The route passes `request.signal` to the work: the sample's `searchSample(q, signal)`, a data tier's database call. A request the browser already cancelled gets `499`.
- An aborted request is not an error: no toast, no log. A failed one is: say so in place (`role="alert"`).
- Show results only for the current text: clearing the box clears the list. Announce the count in a polite live region.

## 4. Virtualize long lists

Any list that can pass 100 rows (`LAYOUT_ROW_LIMIT`) renders through `<VirtualList>`: at or below the limit it renders every row; above it, only the rows in view plus 8 each way. Rows are measured, so they may vary in height; give the scroll box a height through `className`, which replaces the default `max-h-svh`. Animated lists (`MotionRows`) already stop animating layout past the same limit. No check: a static check cannot know how long a list gets.

## 5. Images: modern formats at the right size, blur placeholders

- Every image is `<Img>` (next/image); a raw `<img>` outside `ui/` fails `raw-img`.
- `next.config.ts` serves AVIF, then WebP, each at the width `sizes` asks for. A `fill` image must say how wide it renders: `sizes="(min-width: 768px) 33vw, 100vw"` (`img-sizes`). Fixed images give `width` and `height`, which also reserve their space.
- Blur: a raster static import (`import pic from "./pic.jpg"`) blurs from its own data; a remote image needs `blurDataURL` (store a tiny base64 preview with the record). SVG and GIF imports have no blur data. Without any, `<Img>` renders no placeholder: give it a `bg-secondary` box.
- Above the fold, pass `priority` to the one hero image; everything else loads lazily.
- **Cloudflare target:** Next's optimizer does not run on Workers. `src/lib/images/cloudflare-loader.ts` sends images through Cloudflare Images (`/cdn-cgi/image/width=…,quality=75,format=auto/…`); turn on Image Transformations for the zone. Under `next dev` the loader returns the original file, since nothing serves `/cdn-cgi/image/` locally.

## 6. Fonts: preloaded, with a fallback that matches size

`src/app/fonts.ts` loads the body font through `next/font`: self-hosted, preloaded, `display: "swap"`, and `adjustFontFallback` resizes the local fallback to the font's metrics, so text does not move when the font arrives. The layout puts `body.variable` on `<html>`; `theme.css` reads it as `--font-sans`. `@font-face` in CSS or a Google Fonts `<link>` fails `font-loading`. Swap the font in `fonts.ts` only; one family, two weights at most.

## 7. Prefetch on hover or touch start

`<PrefetchLink href="/reports" query={reportsQuery}>` prefetches the route, and the data the next page reads first, the moment the pointer arrives or a finger lands: about 100-300 ms before the click. It prefetches once, and only on intent, not every link in view. Use it for navigation to data-heavy pages; plain `Link` is fine elsewhere.

## 8. Act on pointer down

`<Press activateOn="pointerdown">` acts when the primary mouse button goes down instead of on release, saving about 100 ms; the click that follows does nothing more. Touch and pen keep click, because a finger landing on a button may be starting a scroll or swipe. Keyboard and screen readers keep click too. Use it only for instant, reversible UI: tabs (`TabIndicator`), toggles (`ThemeSwitch`), menus, selection. Keep submits and destructive actions on click.

## 9. Keep the first load small

Measured on the sample app (gzip, modern browsers): a plain page ships about 224 KB of JS, /records about 385 KB, /overview about 412 KB (React Aria for the filters and the report form). Three things grow it quietly:

- **zod in the browser.** Any value import from a module that builds zod schemas ships zod (about 30 KB gz). Import constants from a zod-free module (`src/lib/observability/limits.ts`), check query params by hand (`src/lib/data-views/paging.ts`), and load a schema with `await import()` when the browser needs it on demand (the CSV import preview). `client-zod` fails a static path from a `"use client"` file to zod; `import type`, server actions and dynamic imports end the walk.
- **Dialogs nobody opened yet.** The command palette and the `?` shortcut sheet load through `next/dynamic` with `ssr: false` (`lazy-command-palette.tsx`), keeping cmdk out of every route. A helper the comboboxes share must not import cmdk (`fold.ts` vs `palette-filter.ts`).
- **One import that drags a library.** Before adding a client import, check where it lands: build, then sum the chunks each `.next/server/app/<locale>/<route>.html` references (skip `noModule` scripts).

## Check a page

```bash
bun run test tests/architecture
```

Then, in the browser with the network throttled to Fast 4G: reload (data appears with the HTML), navigate away and back (no skeleton), type fast in a search (one request per pause; the Network panel shows earlier ones cancelled), archive with the network offline (the row comes back with a message), and scroll a 500-row list (smooth, under 100 rows in the DOM).

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
