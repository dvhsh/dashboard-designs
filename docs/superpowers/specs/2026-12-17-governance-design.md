# Governance: copy, cache scope, reachability, typed routes, Cache Components on Workers

Approach A picked by David ("a"). Seventh skill of `2026-12-17-skills-roadmap.md`.

## Intent

cps-sh/dash learned four rules the hard way: dashes in visible copy read as machine-written, a `"use cache"` read without the audience in its key serves one org's data to another, a page nobody links to rots, and a page without metadata has no tab title. ANPR runs `typedRoutes` and Cache Components on OpenNext. The template has the metadata rule already; this phase brings the rest, turns on typed routes, and re-tests Cache Components on the Cloudflare target, which is off today because page renders hung under `wrangler dev`.

## Goals

- `skills/dashboard-governance/SKILL.md`: each rule, what it catches, how to fix a finding, how allowlists work, the Cloudflare cache setup.
- `checkNoDashes`: no em or en dash as punctuation in visible text (string literals and JSX text, comments stripped) under `src/app` and `src/components`. A lone dash used as an empty-cell placeholder (`"–"` or `>–<`) passes.
- `src/lib/cache/cache-scope.ts`: `CacheScope` (`{ kind: "user"; userKey }` HMAC of the user id, never the id; `{ kind: "role"; role }`; `{ kind: "public" }`) and `scopeOf(session)`. The template has no orgs, so no org scope.
- `checkCacheScope`: every `"use cache"` function under `src/lib` takes a `CacheScope` parameter; no file whose path names a security surface (`session`, `passkey`, `api-key`, `secret`, `audit`, `/auth/`, `two-factor`) contains `"use cache"`.
- A sample: one cached read using `CacheScope`, so the kit has a caller.
- `checkReachability`: every static page is in `NAV` (palette and nav) or in a `PARENT_LINKED` table naming the parent file that holds its link; every `[param]` page needs a `PARENT_LINKED` entry with an exact link text; entries for missing routes or links fail (reverse check).
- `typedRoutes: true` in `next.config.ts` on every target; every app typechecks with it.
- Cloudflare: `open-next.config.ts` with `enableCacheInterception: false` (and the cache overrides ANPR uses if needed), then re-test `cacheComponents: true` under `wrangler dev`. If pages render, turn it on in the Cloudflare target and drop the warning in `dashboard-stack`; if not, keep it off and write the observed failure into `dashboard-stack`.

## Non-goals

- cps's internal-service-name copy check (cps specific).
- Org scope (no orgs in the template).
- Deploying to Cloudflare to test; `wrangler dev` and the OpenNext build only.

## Anti-goals

- An allowlist entry that outlives what it excuses (every allowlist checked in reverse).
- A cached read whose key lacks its audience.
- Copy rules that fire on code, comments, or URLs.
- Turning Cache Components on for Workers without seeing a page render.

## Approaches

- **All of it in one phase (picked).** Checks, kit, typed routes and the Cloudflare re-test together; the re-test's fallback is "keep it off, document why".
- Split checks from platform switches. Rejected: two reviews for one theme.
- Checks only, platform as spikes. Rejected: leaves `typedRoutes` and the Workers question open again.

## Constraints

- Arrow functions, file headers, JSDoc, tests mirroring `src/`, every `src/lib` module tested, no markup tests.
- Rules in `templates/stack/tests/architecture/rules/governance.ts`, registered in `architecture.test.ts`, plugin-side tests in `tests/rules/governance.test.ts`.
- No new dependency.
- Four apps (pg, mongo, pgcf, d1) green; pg `next build`; d1 OpenNext build; `bench:a11y` and `bench:mobile` on e2e-pg. No Cloudflare deploys.

## Left to the builder

Sample cached read, exact regexes, `PARENT_LINKED` location, which OpenNext overrides the test needs.

## Verification

Plugin check; the four apps; `wrangler dev` page render on e2e-d1 with Cache Components on. One review at the end.

## Settled after the builder check (Claude's calls)

- **One owner for cache rules.** `rules/server.ts` already bans `"use cache"` in auth, session, key, audit and permission files and at file level. `checkCacheScope` goes there beside it, with one merged security word list; `governance.ts` holds `no-dashes` and `reachability` only.
- **Cloudflare overlay stays small.** Ship the smallest config that renders: `enableCacheInterception: false` first. KV, D1 tag cache and DO queue overrides ship only if the render test fails without them; then SKILL.md lists their bindings and setup.
- **Sample scope.** The sample cached read is role scoped (no secret needed). `userKey` HMACs with the existing `BETTER_AUTH_SECRET`; no new env var.
- **`[param]` pages.** Covered by plugin-side tests only; no sample detail page.
- **NAV source.** `src/constants/nav.ts`; `PARENT_LINKED` lives beside it.
- **Every target.** `typedRoutes: true` in the stack `next.config.ts` and in the Cloudflare edits in `dashboard-stack` step 6b.
- **"Renders".** `/overview` and `/records` return 200 with content under `wrangler dev` on e2e-d1, cold and on reload.

## Review (2026-12-17)

Built as planned, with these changes: Cache Components stay off on Workers after the re-test (interception off, ANPR's KV, D1 and Durable Object overrides, a bare root layout and Next 16.5.2 all still hang page renders; with them off the build renders), so no shared page uses `"use cache"` and the kit's caller is the SKILL.md example; `cache-scope` stayed in `rules/server.ts` and gained `secrets`; target-only pages go in a per-target `src/constants/target-nav.ts` spread into `NAV` (a target may not overwrite a stack file), and Cloudflare lists `/admin/metrics` there; the root `/` always counts as reachable; `typedRoutes` puts `Route` on `NavItem.href`, `PrefetchLink` and `pageHref`, with commented casts for palette hrefs and the sign-in redirect (the template ships no `/sign-in` page).

Fixed after review, each with a test that failed first: `no-dashes` flags only dashes in strings and JSX text, so a regex or code dash passes; a `PARENT_LINKED` link inside a comment no longer counts; intercepting segments like `(..)photo` stay in the route; `PARENT_LINKED` is read by brace matching, so a one-line table works; `scopeOf` throws on a per-user read while signed out instead of sharing the public entry.

No deferred minors.
