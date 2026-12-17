# File headers and JSDoc

Every `.ts` and `.tsx` file under `src/` and `tests/` starts with this block, before imports and before `"use client"` or `"use server"`:

```ts
/**
 * @file cache.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Cache tags and one invalidate() helper.
 * @whererun [SERVER]
 */
```

- `@file`: the file name, not the path.
- `@author`: the project owner. For David's projects, `David Heffler (@dvhsh)`.
- `@created`: the date the file was first written, `YYYY-MM-DD`. Never updated.
- `@description`: one line on what the file owns. Not how it works.
- `@whererun`: exactly one of `[SERVER]`, `[CLIENT]`, `[SHARED]`. `[CLIENT]` for files with `"use client"`, `[SERVER]` for files that import server-only code, `[SHARED]` for pure code that runs in both.

Next.js wants `"use client"` as the first statement. A comment before it is fine; the directive still comes before any import.

The architecture test `file headers` fails on a missing tag, a header placed after a directive, an `@created` that is not `YYYY-MM-DD`, or a bad `@whererun`. The `no eslint or prettier config` test fails on any ESLint or Prettier config file at the root.

## JSDoc

Every export gets a JSDoc block. Use `@param` for each parameter and `@returns` when the return is not obvious from the name. React components document their props type instead of each prop.

```ts
/**
 * Invalidate every cached read that depends on a tag.
 * @param tag One of CACHE_TAGS.
 */
export function invalidate(tag: CacheTag): void {}
```

Comments say why, never what. Delete a comment that repeats the code.
