# Guardrails (Harvest Tier 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every generated dashboard ships the full set of architecture tests and gates from harvest Tier 1 plus the component-structure rules, so drift fails `bun run check` instead of needing a cleanup pass.

**Architecture:** Rules are pure functions `(root, options) => Violation[]` in `templates/stack/tests/architecture/rules/`, one file per concern, regex and text scans only (no compiler). The plugin repo tests each rule against `tests/fixtures/<case>/`. Each generated app gets `tests/architecture/config.ts` (boundary table, allowlists with reasons) and one `architecture.test.ts` that runs every rule.

**Tech Stack:** TypeScript, Vitest, Biome, GitHub Actions. Ported from cps dash `tests/architecture/` (paths in the harvest doc).

**Spec:** `docs/superpowers/specs/2026-12-16-base-harvest.md` (Tier 1) and `docs/superpowers/specs/2026-12-16-dashboard-framework-design.md` ("Decisions 2026-12-16", component structure).

## Global Constraints

- Rules use `node:fs` and regex only. No TypeScript compiler, no new runtime deps.
- Every rule returns `Violation[]` (`{ rule, path, message }`), sorted by path, message names the fix.
- Allowlists are `Record<path, reason>`; an entry whose file no longer violates (or no longer exists) is itself a violation (`stale-allowlist`).
- Component tiers: `src/components/ui` imports nothing from `@/components`, `@/lib`, `@/app`; `shared` imports only `ui`; an area imports `ui` and `shared`, never another area; `lib`, `utils`, `constants` never import `@/components` or `@/app`; `utils` and `constants` never import `@/lib`.
- One component per `.tsx` file; file `kebab-name.tsx` exports `KebabName`. Route files (`page`, `layout`, `loading`, `error`, `not-found`, `global-error`, `template`, `default`) define only their default export.
- Nothing osu-specific. Nothing cps-specific (no cps names, roles or service lists).
- Template files carry the house header with `{{created}}`, `{{owner}}`, `{{github}}`.
- `@vitest/coverage-v8` is added to `references/dependencies.md` (needed by the approved coverage floor, item 15).
- No em dashes in prose.

## Review Focus

1. A component file exporting one component plus a small private helper component (a common Claude habit) must fail `one-component-per-file`. Owner: Task 3, fixture `two-components`.
2. Imports written as relative paths (`../../billing/x`) must be caught by the boundary rules, not only `@/` imports. Owner: Task 2, fixture `relative-cross-area`.
3. A `catch {}` with a reason comment on the line inside the block must pass; an empty `catch {}` must fail. Owner: Task 4.
4. Type-only exports (`export type`) in a `"use server"` file must fail (Next crashes on non-async exports). Owner: Task 4.
5. A fresh generated app (only placeholder page) must pass every rule with empty allowlists. Owner: Task 8 end-to-end.

---

## File Structure

```
templates/stack/tests/architecture/
  rules/files.ts          walk, rel, stripComments, readImports, Violation type
  rules/allowlist.ts      applyAllowlist (filters + reports stale)
  rules/structure.ts      moved from rules.ts: folder map, colocated tests, headers, deps, forbidden files
  rules/boundaries.ts     import-graph engine + component/lib tier rules
  rules/components.ts     one component per file, file name match, route files compose only
  rules/errors.ts         swallowed errors, no console
  rules/server.ts         "use server" exports, cache scope
  rules/mirror.ts         test mirror
  rules/env.ts            env example
  rules/routes.ts         metadata, loading files, boundary inventory, ui primitives
  config.ts               per-app tables and allowlists (rendered into apps)
  architecture.test.ts    runs every rule
templates/stack/biome.json            strict config (replaces create-next-app's)
templates/stack/src/app/not-found.tsx, global-error.tsx, loading.tsx   minimal, structural
templates/stack/src/components/shared/route-skeleton.tsx              minimal aria-busy skeleton
templates/governance/.github/workflows/{ci.yml,secrets.yml,codeql.yml}
tests/rules/<concern>.test.ts         plugin-side tests, one per rules file
tests/fixtures/<case>/
```

### Task 1: Split rules into a folder, add shared helpers and allowlists

**Files:**
- Create: `templates/stack/tests/architecture/rules/{files,allowlist,structure}.ts`, `tests/rules/allowlist.test.ts`, `tests/rules/files.test.ts`
- Delete: `templates/stack/tests/architecture/rules.ts`
- Move: `tests/rules.test.ts` to `tests/rules/structure.test.ts` (imports updated)

**Interfaces:**
- Produces in `files.ts`: `type Violation = { rule: string; path: string; message: string }`, `walk(dir: string): string[]`, `rel(root: string, file: string): string`, `sourceFiles(root: string, dir?: string, ext?: RegExp): string[]` (relative paths, default `src`, `/\.tsx?$/`), `stripComments(source: string): string` (keeps strings, removes `//` and `/* */`), `readImports(source: string): string[]` (specifiers from `import ... from`, `export ... from`, `import("x")`).
- Produces in `allowlist.ts`: `type Allowlist = Record<string, string>`, `applyAllowlist(rule: string, found: Violation[], allow: Allowlist): Violation[]` (drops allowed paths, adds `{rule: "stale-allowlist", path, message}` for allow keys with no matching violation; empty reason is itself a violation).
- `structure.ts` keeps the existing exported names unchanged.

- [ ] **Step 1:** Failing tests: `"readImports finds static, re-export and dynamic imports"` (source with all three returns 3 specifiers), `"stripComments keeps strings containing //"` (`const u = "http://x"; // c` keeps the URL), `"allowlist drops allowed and reports stale"` (found `[a]`, allow `{a: "why", b: "why"}` returns one `stale-allowlist` for `b`), `"empty reason fails"`.
- [ ] **Step 2:** `bunx vitest run tests/rules`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement; move `rules.ts` content into `structure.ts`, importing `walk`/`rel`/`Violation` from `files.ts`.
- [ ] **Step 4:** `bun run check`. Expected: all previous 17 tests plus the new ones pass.
- [ ] **Step 5:** Commit `refactor: split architecture rules into a folder`.

### Task 2: Import boundaries

**Files:**
- Create: `rules/boundaries.ts`, `tests/rules/boundaries.test.ts`, fixtures `boundaries-good`, `cross-area`, `relative-cross-area`, `ui-imports-lib`, `shared-imports-area`, `lib-imports-components`

**Interfaces:**
- Consumes: `sourceFiles`, `readImports`, `stripComments` (Task 1).
- Produces: `type BoundaryRule = { name: string; from: RegExp; forbid: (target: string, fromPath: string) => boolean }` where `target` is the import resolved to a repo path (`@/x` to `src/x`, relative resolved against the importer, packages left as-is); `HOUSE_BOUNDARIES: BoundaryRule[]` (the tier rules in Global Constraints); `checkBoundaries(root: string, rules?: BoundaryRule[]): Violation[]`.

- [ ] **Step 1:** Failing tests: `"good tiers pass"`; `"area importing another area fails"` (path `src/components/billing/invoice.tsx`, message names `src/components/users/`, says "move it to shared/"); `"relative cross-area import fails"`; `"ui importing lib fails"`; `"shared importing an area fails"`; `"lib importing components fails"`.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Implement. Rule names: `area-isolation`, `ui-is-leaf`, `shared-uses-ui-only`, `lib-is-leaf`, `utils-constants-pure`.
- [ ] **Step 4:** Run, expect PASS. Commit `feat: import boundary rules`.

### Task 3: Component structure

**Files:**
- Create: `rules/components.ts`, `tests/rules/components.test.ts`, fixtures `components-good`, `two-components`, `name-mismatch`, `page-with-component`

**Interfaces:**
- Produces: `checkOneComponentPerFile(root): Violation[]` (counts PascalCase function or const-arrow declarations returning JSX, exported or not, in `src/**/*.tsx`), `checkComponentFileNames(root): Violation[]` (in `src/components/**`, the exported component must be the PascalCase of the file name), `checkRouteFilesCompose(root): Violation[]` (route file names listed in Global Constraints may declare only their default export component).

- [ ] **Step 1:** Failing tests: `"one component per file passes"`, `"second private component fails"` (message says "move Row to row.tsx"), `"file name mismatch fails"` (`invite-dialog.tsx` exporting `InviteUserDialog`), `"page declaring a component fails"`.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Implement. Hooks (`useX`) and non-JSX helpers are not components.
- [ ] **Step 4:** Run, expect PASS. Commit `feat: component structure rules`.

### Task 4: Errors, console and server-action exports

**Files:**
- Create: `rules/errors.ts`, `rules/server.ts` (server-actions part), `tests/rules/errors.test.ts`, `tests/rules/server.test.ts`, fixtures `errors-good`, `swallowed`, `console-use`, `use-server-bad`

**Interfaces:**
- Produces: `checkSwallowedErrors(root, allow?: Allowlist): Violation[]` (empty `catch {}`, `catch (e) {}`, `.catch(() => {})`, `.catch(() => null|undefined)` without a comment on the line above or the first line inside), `checkNoConsole(root, allow?: Allowlist): Violation[]` (`console.` in `src/**` after `stripComments`), `checkUseServerExports(root): Violation[]` (files whose first statement is `"use server"` may only `export async function` or `export const x = async`; `export type`, `export interface`, `export const` non-async, re-exports all fail).

- [ ] **Step 1:** Failing tests: `"empty catch fails"`, `"catch with reason comment passes"`, `"promise catch returning null fails"`, `"console.log fails, allowlisted path passes"`, `"use server type export fails"`, `"use server non-async const fails"`, `"use server async exports pass"`.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Implement. Biome's `noConsole` is set to error in Task 7, so this rule exists for allowlist reasons and as a backstop.
- [ ] **Step 4:** Run, expect PASS. Commit `feat: error, console and server action rules`.

### Task 5: Test mirror, env example, cache scope

**Files:**
- Create: `rules/mirror.ts`, `rules/env.ts`, add to `rules/server.ts`; tests `tests/rules/{mirror,env}.test.ts`, extend `server.test.ts`; fixtures `mirror-good`, `mirror-missing`, `mirror-orphan`, `env-good`, `env-missing-key`, `env-real-secret`, `cache-good`, `cache-unscoped`, `cache-auth-path`

**Interfaces:**
- Produces: `checkTestMirror(root, allow?: Allowlist): Violation[]` (every `src/(lib|utils)/**/*.ts` with an exported function has `tests/<same path>.test.ts` or `tests/<same path>.<aspect>.test.ts`; every `tests/**/*.test.ts(x)` outside `tests/architecture`, `tests/_helpers`, `tests/fixtures` maps to an existing source); `checkEnvExample(root): Violation[]` (keys in the `z.object({...})` of `src/lib/env.ts` plus every `NEXT_PUBLIC_\w+` in `src/**` appear in `.env.example`, each preceded by a `#` comment line; keys matching `/SECRET|TOKEN|KEY|PASSWORD/` must have an empty value or one containing `change-me`); `checkCacheScope(root, sensitive?: RegExp): Violation[]` (every function containing `"use cache"` in `src/lib/**` has a parameter typed `CacheScope`; files matching `sensitive`, default `/(auth|session|api-key|apikey|audit|passkey|two-factor|permission)/`, contain no `"use cache"`).

- [ ] **Step 1:** Failing tests, one per fixture, each asserting the violation path and that the message names the fix.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run, expect PASS. Commit `feat: test mirror, env example and cache scope rules`.

### Task 6: Route rules and UI primitives

**Files:**
- Create: `rules/routes.ts`, `tests/rules/routes.test.ts`, fixtures `routes-good`, `page-no-metadata`, `duplicate-title`, `no-loading`, `missing-not-found`, `raw-button`
- Create templates: `templates/stack/src/app/not-found.tsx`, `global-error.tsx`, `loading.tsx`, `templates/stack/src/components/shared/route-skeleton.tsx`

**Interfaces:**
- Produces: `checkMetadata(root, allowDuplicates?: Allowlist): Violation[]` (every `page.tsx` exports `metadata` or `generateMetadata`; static `title` strings unique), `checkLoadingFiles(root, allow?: Allowlist): Violation[]` (every folder with `page.tsx` has a `loading.tsx` in it or an ancestor segment, and each `loading.tsx` imports from `@/components/shared/` a name ending `Skeleton`), `checkBoundaryInventory(root, expected: string[]): Violation[]` (the set of `error.tsx`, `global-error.tsx`, `not-found.tsx` under `src/app` equals `expected`), `checkUiPrimitives(root, allow?: Allowlist): Violation[]` (no `<button`, `<input`, `<select`, `<textarea`, `<label`, `<dialog` in `.tsx` outside `src/components/ui/`).
- `RouteSkeleton` renders `<div aria-busy="true" data-route-skeleton>` with no styling decisions (UI stage restyles it). `global-error.tsx` is `"use client"`, owns `<html><body>`, shows `error.digest`. Templates must pass every rule.

- [ ] **Step 1:** Failing tests per fixture.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Implement rules and templates.
- [ ] **Step 4:** Run, expect PASS. Commit `feat: route and ui primitive rules`.

### Task 7: Strict Biome, CI gates, coverage floor

**Files:**
- Create: `templates/stack/biome.json`, `templates/governance/.github/workflows/secrets.yml`, `codeql.yml`
- Modify: `templates/governance/.github/workflows/ci.yml`, `templates/stack/vitest.config.ts`, `references/dependencies.md`, `skills/dashboard-stack/SKILL.md` (step 5 replaces the scaffold `biome.json`; step 4 adds `@vitest/coverage-v8`), `tests/render.test.ts`

**Interfaces:**
- `biome.json`: ported from `doki/biome.json` (next, react, test domains; a11y recommended; `noConsole: error`; `useSortedClasses` for Tailwind; arrow-function components; `noNonNullAssertion` off under `tests/**`); `files.includes` excludes `.next`, `node_modules`, `tests/fixtures`. `$schema` points at the installed Biome (`./node_modules/@biomejs/biome/configuration_schema.json`), so no version is pinned.
- `ci.yml` order: frozen install, `bun audit`, lint, typecheck, `test:ci` (coverage), build. `secrets.yml`: gitleaks on push and PR. `codeql.yml`: javascript-typescript weekly and on PR.
- `vitest.config.ts`: coverage v8 over `src/lib/**` and `src/utils/**`, thresholds 90 lines/functions/branches/statements, `perFile: false`; script `test:ci` = `vitest run --coverage`.

- [ ] **Step 1:** Failing test in `tests/render.test.ts`: `"governance ships secrets and codeql workflows"` (files exist after render; `ci.yml` contains `bun audit` and `test:ci`).
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Write the files; update the skill steps and the dependency list (row: `@vitest/coverage-v8 | dev | Coverage floor`).
- [ ] **Step 4:** `bun run check`. Expected: PASS. Commit `feat: strict biome, ci security gates, coverage floor`.

### Task 8: Wire into apps and verify end to end

**Files:**
- Create: `templates/stack/tests/architecture/config.ts`
- Modify: `templates/stack/tests/architecture/architecture.test.ts`, `skills/dashboard-stack/SKILL.md` (audit mode copies the `rules/` folder and `config.ts`), `references/folder-map.md` (component tiers and route-file rule), `CHANGELOG.md`

**Interfaces:**
- `config.ts` exports `BOUNDARIES = HOUSE_BOUNDARIES`, `EXPECTED_BOUNDARIES = ["src/app/global-error.tsx", "src/app/not-found.tsx"]`, and one empty `Allowlist` per allowlisting rule (`SWALLOWED`, `CONSOLE`, `TEST_MIRROR`, `LOADING`, `UI_PRIMITIVES`, `DUPLICATE_TITLES`), each with a comment saying entries need a reason and stale ones fail.
- `architecture.test.ts`: one `test` per rule, each `expect(applyAllowlist(name, check(root), ALLOW)).toEqual([])`.

- [ ] **Step 1:** Fresh e2e in a scratch folder following both skills exactly (governance, then stack, including the new biome.json and coverage dep).
- [ ] **Step 2:** `bun run check` and `bun run test:ci` in the app. Expected: all pass with empty allowlists.
- [ ] **Step 3:** Plant one violation per rule (cross-area import, two components in a file, empty catch, `console.log`, a page without metadata, a raw `<button>`, a lib function without a test, a missing env key, an unscoped `"use cache"`). Expected: each fails with its rule name. Remove them.
- [ ] **Step 4:** Fold any drift back into templates or skill, CHANGELOG lines under Unreleased, commit `feat: wire guardrails into generated apps`.
