# Governance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `no-dashes` and `reachability` checks, a `CacheScope` kit, `typedRoutes` on, and a settled answer on Cache Components for Workers, taught by `dashboard-governance`.

**Architecture:** New rules in `tests/architecture/rules/governance.ts`; `checkCacheScope` stays in `rules/server.ts`. `CacheScope` in `src/lib/cache/cache-scope.ts` uses Web Crypto so it runs on Node and Workers. `PARENT_LINKED` sits beside `NAV` in `src/constants/nav.ts`.

**Tech Stack:** Next 16, Vitest, Biome, OpenNext.

**Spec:** `docs/superpowers/specs/2026-12-17-governance-design.md`

## Global Constraints

- Arrow functions, file headers, JSDoc on every export, tests mirror `src/`, no markup tests, no new dependency.
- Every allowlist or table is checked in reverse.
- Four apps green; pg `next build`; d1 OpenNext build; bench a11y and mobile on e2e-pg. No deploys.

## Review Focus

- A dash inside a URL, a regex, a comment or a className must not fail `no-dashes` (Task 2 cases).
- A lone `"–"` placeholder passes; `"a – b"` fails (Task 2).
- A route group `(dashboard)` and a `[param]` segment map to the right route (Task 3).
- A `PARENT_LINKED` entry whose file lost its link fails (Task 3).
- The user key never contains the user id and differs per secret (Task 1).

---

### Task 0 (done before the plan): Cloudflare re-test

Result in the ledger: Cache Components still hang page renders on Workers (interception off, ANPR overrides, minimal layout, Next 16.5.2 all tried). Keep `cacheComponents: false` on the Cloudflare target; `dashboard-stack` 6b records what was tried. Consequence: no `"use cache"` caller ships in shared pages (a Workers build would fail), so the kit's caller is the SKILL.md example.

### Task 1: CacheScope kit

**Files:** Create `templates/stack/src/lib/cache/cache-scope.ts`, `templates/stack/tests/lib/cache/cache-scope.test.ts`; Modify `rules/server.ts` `SENSITIVE` (add `secret`) and `tests/rules/server.test.ts`.

**Produces:**
- `type CacheScope = { kind: "public" } | { kind: "role"; role: string } | { kind: "user"; userKey: string }`.
- `PUBLIC_SCOPE: CacheScope`; `roleScope(role: string): CacheScope`.
- `userScope(userId: string, secret: string): Promise<CacheScope>`: HMAC-SHA256 via `crypto.subtle`, base64url.
- `scopeOf(actor: { kind: string; id: string | null; role?: string } | null, secret: string, per: "role" | "user"): Promise<CacheScope>`: null actor gives public.

- [ ] Tests: role scope keeps role; user key stable for one id and secret, differs per id and per secret, never contains the id; null actor gives public. Server rule: a `secret` path with `"use cache"` fails.
- [ ] FAIL, implement, PASS, commit.

### Task 2: no-dashes

**Files:** Create `rules/governance.ts` (`checkNoDashes(root)`), `tests/rules/governance.test.ts`; Modify `architecture.test.ts`.

- Scan `src/app` and `src/components` `.tsx`; `stripComments`; mask `"–"`, `"—"`, `>–<`; any remaining U+2013 or U+2014 inside a string literal or JSX text is `no-dashes` with `file:line`. Message: "use a comma, colon or parentheses, not a dash".
- [ ] Tests: JSX text dash fails; string dash fails; comment dash passes; lone placeholder passes; `.ts` lib file passes.
- [ ] FAIL, implement, PASS, commit.

### Task 3: reachability

**Files:** Modify `templates/stack/src/constants/nav.ts` (`PARENT_LINKED: Record<string, { parent: string; file: string; link?: string }>`, empty), `rules/governance.ts` (`checkReachability(root)`), `templates/target/cloudflare/src/constants/nav.ts` (NAV plus `/admin/metrics`), tests.

- Route from page file: drop `src/app`, `(group)` segments and `/page.tsx`; `/` for root.
- Static route: in NAV hrefs, or a `PARENT_LINKED` key whose `file` contains `link ?? href="<route>"`. Dynamic route (`[`): needs a `PARENT_LINKED` entry with `link`.
- Reverse: a `PARENT_LINKED` key with no page, or whose file is missing or lacks the link, fails.
- [ ] Tests: NAV page passes; orphan fails; parent-linked passes; lost link fails; dynamic without entry fails; group stripped; stale key fails.
- [ ] FAIL, implement, PASS, commit.

### Task 4: typedRoutes

**Files:** `templates/stack/next.config.ts`; `skills/dashboard-stack/SKILL.md` 6b (keep `typedRoutes`, record re-test); fix any hrefs the typecheck flags.

- [ ] Sync four apps, typecheck each, fix, commit.

### Task 5: Skill and docs

**Files:** `skills/dashboard-governance/SKILL.md`; README row, CHANGELOG, `plugin.json`, stack SKILL file list, sibling descriptions.

- [ ] `bun run check` passes; commit.

### Task 6: Gates

- [ ] `gate.sh` four apps; pg build; d1 OpenNext build; bench a11y and mobile on e2e-pg.
