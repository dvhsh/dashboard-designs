# Performance review, v1.0.0

Date: 2026-12-18 · Branch: `v1/perf`

Measured on a clone of the e2e-pg scratch app, production build, dummy env. Follows the 2026-12-17 review; its fixes and rulings stand, including no session cookie cache.

## First-load JS (gzip KB, modern browsers, noModule polyfills excluded)

Sum of the chunks each prerendered `.next/server/app/en/<route>.html` references.

| Route | Before | After | Change |
|---|---|---|---|
| plain page (/accessibility, /legal, /help, auth pages) | 274 | 224 | -50 (-18%) |
| /settings | 333 | 284 | -49 |
| /records | 434 | 385 | -49 |
| /overview | 461 | 412 | -49 |

## bench:speed (desktop, median, ms)

| Route | Before LCP cold / click to content | After |
|---|---|---|
| /overview | 76 / 153 | 84 / 138 |
| /records | 72 / 100 | 76 / 100 |
| /help | 76 / 63 | 56 / 67 |

TTFB is 4-6 ms everywhere, before and after. On localhost with no throttling these numbers move by 10-20 ms between runs, so the byte counts are the real evidence; on a phone over 4G, 50 KB gz is roughly 100-150 ms of download plus parse.

bench:a11y: no findings. bench:mobile: all routes pass.

## Fixed

- **zod shipped on every page (about 30 KB gz).** `observability/client.ts` (crash and vitals senders in the root layout) imported three size limits from `schemas.ts`, which builds zod schemas. The limits now live in `observability/limits.ts`; `schemas.ts` re-exports them.
- **zod again on /records.** `parseListQuery` and `decodeCursor` in `data-views/paging.ts` run in the browser and used zod for four tiny checks. They are plain checks now, same results (existing paging tests pass unchanged).
- **The CSV import preview pulled zod into /records.** `records-import.tsx` now loads `record-schema.ts` with `await import()` when a file is picked.
- **cmdk was back in every route's first load (about 18 KB gz).** The `?` shortcut sheet imported it eagerly; it now loads like the palette (`LazyShortcutSheet`, `ssr: false`). `fold.ts` imported cmdk for `paletteFilter`, which dragged cmdk into the combobox pages; `paletteFilter` moved to `lib/command/palette-filter.ts`.
- **New rule `client-zod`** walks static value imports from each `"use client"` file and fails on zod. `import type`, `"use server"` modules and `import()` end the walk. On the pre-fix app it reports the three files above.

## Rulings

- **Motion stays fully loaded (about 39 KB gz).** Unchanged from 2026-12-17: LazyMotion means moving about 30 components to `m.*`, a motion-skill change.
- **React Aria stays in the first load on /records and /overview (145-190 KB gz).** The filters and the report form render on load; lazy loading them shifts layout. Same reasoning as the earlier report form ruling.
- **API GETs keep `Cache-Control: no-store`.** Every one is per user or per workspace. `_next/static` is already immutable from Next.js; fonts go through next/font, images through next/image.
- **No `use cache` additions.** Dashboard reads are per-actor and must reflect writes at once; the existing CacheScope pattern covers shared reads.
- **Postgres `@>` filters unchanged.** Still left to a Postgres-specific pass, as ruled before.
