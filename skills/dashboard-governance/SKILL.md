---
name: dashboard-governance
description: Use when adding a page, a cached read or visible copy to a dashboard-designs app, or when no-dashes, reachability, cache-scope or a typed-routes error fails - a page nobody links to, a "use cache" function without its audience in the key, an em or en dash in UI text, an href to a route that does not exist, or the question of Cache Components on Cloudflare Workers. Also use first in a new, empty app folder, to add the licence, AGENTS.md, CI and repo files. Stages 1 and 3 of the dashboard-designs flow; stage 1 comes before dashboard-stack. Triggers on "governance", "reachability", "orphan page", "unlinked page", "use cache", "cache scope", "cache key", "typed routes", "typedRoutes", "Route type", "em dash", "en dash", "copy rule", "cacheComponents on Workers".
---

# Dashboard governance

These rules keep a dashboard honest as it grows: every page is reachable, every cached read names its audience, every link points at a real route, UI copy reads like a person wrote it, and the env example lists every key the app reads. All are architecture checks in `tests/architecture/`, except links, which `next build` and the typecheck check; fix the code, never add an allowlist entry for them.

| File | Use |
|---|---|
| `src/constants/nav.ts` | `NAV` (pages in the nav and palette) and `PARENT_LINKED` (pages linked from another page) |
| `src/constants/target-nav.ts` | `TARGET_NAV`: pages only one deploy target has (Cloudflare: `/admin/metrics`), appended to `NAV` |
| `src/lib/cache/cache-scope.ts` | `CacheScope`, `PUBLIC_SCOPE`, `roleScope`, `userScope`, `scopeOf` |
| `tests/architecture/rules/governance.ts` | `no-dashes`, `reachability` |
| `tests/architecture/rules/server.ts` | `cache-scope` |
| `next.config.ts` | `typedRoutes: true` |

## New folder (stage 1)

`dashboard-start` sends a new app here before `dashboard-stack`. Ask whether the repo is public (MIT licence) or private (proprietary notice), then render the governance files into the empty folder:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/render.ts" "${CLAUDE_PLUGIN_ROOT}/templates/governance" . \
  --name <app> --description "<one line>" --visibility <public or private> --owner "<name>" --github <handle>
```

It writes the licence, `AGENTS.md`, `CLAUDE.md`, the other repo docs, `.github/`, `.env.example` and the editor and commit configs, and stops if any of them already exists. Then `git init` and make the first commit. Create a GitHub repo (private by default) only after asking. Go on to `dashboard-stack`. The sections below apply once the app exists.

## 1. Every page is reachable (`reachability`)

A new `page.tsx` needs a way in. Pick one:

- A top-level page goes in `NAV`. The nav and the command palette both read it. A page only one target has goes in that target's `TARGET_NAV`.
- A page reached from another page goes in `PARENT_LINKED`, keyed by route, naming the file that holds the link:

```ts
export const PARENT_LINKED: Record<string, ParentLink> = {
  "/records/new": { parent: "/records", file: "src/app/[locale]/(dashboard)/records/page.tsx" },
  "/records/[id]": {
    parent: "/records",
    file: "src/components/shared/record-row.tsx",
    link: "href={`/records/${",
  },
};
```

- A static route's link defaults to `href="<route>"`. A `[param]` route must give `link`, the exact text in the file that builds its URL. Write `link` in double quotes.
- Route groups `(dashboard)` and slots `@modal` are not part of the route. The root `/` always passes.
- The check runs both ways: an entry whose page was deleted, whose file is gone, or whose file lost the link fails. Move or delete the entry with the page.

## 2. Cached reads name their audience (`cache-scope`)

Cache Components cache a `"use cache"` function by its arguments. If the audience is not an argument, one user's data can be served to another. So every `"use cache"` function under `src/lib` takes a `CacheScope`:

```ts
import { type CacheScope, scopeOf } from "@/lib/cache/cache-scope";

export const listTeamReports = async (scope: CacheScope, page: number) => {
  "use cache";
  cacheTag("reports");
  return db.reports.list({ page });
};

// In the page: the same rule the read itself uses to filter.
const actor = await requirePageUser("/reports");
const rows = await listTeamReports(await scopeOf(actor, env.BETTER_AUTH_SECRET, "role"), 1);
```

| Read | Scope |
|---|---|
| Same for everyone, signed in or not | `PUBLIC_SCOPE` |
| Same for everyone with a role | `roleScope(role)`, or `scopeOf(actor, secret, "role")` |
| Filtered per user | `userScope(id, secret)`, or `scopeOf(actor, secret, "user")` |

- The user key is an HMAC of the id with `BETTER_AUTH_SECRET`: cache keys and logs never hold the id. It uses Web Crypto, so it runs on Node and Workers.
- Put `"use cache"` inside each function, never at the top of a file.
- Auth, session, API key, passkey, two-factor, secret, audit and permission code never caches, scoped or not.
- Cloudflare Workers run with Cache Components off (section 4), and `"use cache"` fails that build. Shared template code never uses it; a Coolify-only app may.

## 3. Links point at real routes (`typedRoutes`)

`typedRoutes` makes `next build` and the typecheck fail an `href` or `router.push` to a route with no page. `NavItem.href`, `PrefetchLink`'s `href` and `pageHref` return Next's `Route` type.

- Write links as literals or template literals of real routes: `href={`/records/${id}`}`.
- A string from data (search results, recents) is cast once where it enters navigation, with a comment saying why it is a route: `router.push(href as Route)`.
- Tests use real routes (`/overview`), not invented ones.

## 4. Cache Components on Cloudflare

The Cloudflare target keeps `cacheComponents: false`. Re-tested 2026-12-17 under `wrangler dev` (OpenNext 1.21, Next 16.5): page renders hang until the runtime cancels them, with `enableCacheInterception: false`, with the KV incremental cache, D1 tag cache and Durable Object queue overrides, with a bare root layout, and on Next 16.5.2. With Cache Components off, the same build renders. API routes work either way. Re-test on an OpenNext or Next upgrade: build with `cacheComponents: true`, run `wrangler dev`, and load a page twice.

## 5. Copy (`no-dashes`)

No em dash (—) or en dash (–) as punctuation in strings or JSX text under `src/app` and `src/components`. Use a comma, a colon or parentheses. Comments and `src/lib` are not checked. A lone dash as an empty-cell placeholder (`"–"`, `<td>–</td>`) passes.

## 6. Env files (`env-example`)

The governance layer ships `.env.example`; the Cloudflare target adds `.dev.vars.example`. Both are the reference for configuration: every key the app reads, grouped, with what it does, required or optional, the default, allowed values, how to generate secrets, and which keys `next build` reads. Values stay placeholders; secrets stay blank. A new key goes into `src/lib/env.ts`, `.env.example` and the data tier's `compose.yaml` in the same change, and a secret also into `.dev.vars.example`. The `env-example` rule fails on a key the schema reads that the example lacks, a key with no comment, or a value that looks like a real secret. `.env`, `.env.local` and `.dev.vars` are git-ignored and never committed.

## Check

```bash
bun run test tests/architecture tests/lib/cache
bun run typecheck
```

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
