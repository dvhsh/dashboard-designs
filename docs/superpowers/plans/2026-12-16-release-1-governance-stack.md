# Release 1: Governance and Stack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build (not release) manifest, house rules, and the `dashboard-governance` and `dashboard-stack` skills, which together turn an empty folder into a governed Next.js repo that passes every gate.

**Architecture:** The plugin is Markdown skills plus `templates/` files that skills copy into the target app. Architecture rules are plain functions in `templates/stack/tests/architecture/rules.ts`; the copied app runs them as Vitest tests, and the plugin repo tests the same functions against fixture folders.

**Tech Stack:** Claude Code plugin format, Bun, Next.js, React, Tailwind CSS v4, TypeScript, Biome, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-dashboard-framework-design.md`

## Global Constraints

- No hardcoded version numbers in skills or templates. "Latest" is resolved at run time with `bun pm view <pkg> version`; docs come from Context7.
- `src/` always. Allowed top-level entries in `src/`: `app`, `components`, `lib`, `constants`, `utils`, `hooks`, `types`, `instrumentation.ts`, `proxy.ts`.
- Tests live in top-level `tests/` mirroring `src/`. No `*.test.*` or `*.spec.*` under `src/`.
- Biome only (no ESLint, no Prettier). Vitest for tests.
- Every source file under `src/` and `tests/` starts with the header block: `@file`, `@author David Heffler (@dvhsh)`, `@created YYYY-MM-DD`, `@description`, `@whererun [SERVER|CLIENT|SHARED]`.
- Every export has JSDoc.
- Dependencies limited to `references/dependencies.md`; anything else needs David's OK.
- Prose in docs: no em dashes.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Target folder not empty (has files or a `.git`): skills must stop and ask, never overwrite. Owner: Task 4 and Task 5 skill steps.
2. Bun missing or old: stack skill must detect and say how to install, not fail mid-scaffold. Owner: Task 5.
3. `create-next-app` adds ESLint or files outside the folder map in a newer version: architecture tests must catch it. Owner: Task 3 fixture `extra-top-level`.
4. A header present but with a malformed `@whererun` value: the header rule must fail it. Owner: Task 3 test `rejects bad whererun`.
5. Private repo: governance must write the proprietary licence, not MIT. Owner: Task 4 test.

---

## File Structure

```
.claude-plugin/plugin.json          plugin manifest
.claude-plugin/marketplace.json     single-plugin marketplace
AGENTS.md CLAUDE.md CHANGELOG.md CONTRIBUTING.md   plugin repo governance
package.json biome.json vitest.config.ts           plugin repo's own tooling (tests the rules)
references/file-headers.md          header block + JSDoc rules
references/folder-map.md            allowed src/ layout and what goes where
references/dependencies.md          approved dependency list with reasons
skills/dashboard-governance/SKILL.md
skills/dashboard-stack/SKILL.md
templates/governance/               files copied by stage 1 (with {{placeholders}})
templates/stack/                    files copied by stage 2
templates/stack/tests/architecture/rules.ts      pure rule functions
templates/stack/tests/architecture/architecture.test.ts   app-side runner
tests/rules.test.ts                 plugin-side tests of rules.ts on fixtures
tests/fixtures/<case>/              tiny fake apps
scripts/render.ts                   placeholder renderer used by governance
tests/render.test.ts
```

### Task 1: Plugin manifest and plugin repo governance

**Files:**

- Create: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `package.json`, `biome.json`, `vitest.config.ts`, `.gitignore`, `.editorconfig`
- Modify: `README.md`

**Interfaces:**

- Produces: plugin name `dashboard-designs`, marketplace name `dvhsh`; install line `/plugin marketplace add dvhsh/dashboard-designs` then `/plugin install dashboard-designs@dvhsh`. Scripts `bun run check` = `biome check . && vitest run`.

- [ ] **Step 1:** Write `plugin.json` (`name`, `version: "0.1.0"`, `description`, `author: {name: "David Heffler"}`, `repository`, `license: "MIT"`) and `marketplace.json` (`name: "dvhsh"`, `owner`, `plugins: [{name: "dashboard-designs", source: "./", description}]`).
- [ ] **Step 2:** Run `claude plugin validate .`. Expected: no errors.
- [ ] **Step 3:** Write `AGENTS.md` (purpose, layout above, rule: never pin versions, every template change gets a CHANGELOG line, run `bun run check`), `CLAUDE.md` = `@AGENTS.md`, `CHANGELOG.md` (Keep a Changelog, `## [Unreleased]`), `CONTRIBUTING.md`, README install section listing required skills: superpowers, `modern-web-guidance@googlechrome`, Context7 MCP, shadcn MCP.
- [ ] **Step 4:** `bun init`-free `package.json` with devDeps resolved via `bun add -d @biomejs/biome vitest typescript @types/node`. Run `bun run check`. Expected: Biome passes, Vitest reports no tests (pass with `--passWithNoTests`).
- [ ] **Step 5:** Commit `chore: plugin manifest and repo governance`.

### Task 2: House rules references

**Files:**

- Create: `references/file-headers.md`, `references/folder-map.md`, `references/dependencies.md`

**Interfaces:**

- Produces: the exact header block (Global Constraints), `@whererun` enum `SERVER|CLIENT|SHARED`, the allowed `src/` entries list, the dependency list from spec "Dependency budget" as a Markdown table `| package | kind (runtime/dev) | reason |`.

- [ ] **Step 1:** Write the three files from the spec. `dependencies.md` table must be machine-readable: one package per row, first column in backticks. Rows: next, react, react-dom, zod, better-auth, mongodb, drizzle-orm, pg, redis, pino, cmdk, @modelcontextprotocol/sdk, radix-ui, sonner, motion (runtime; imported as `motion/react`); typescript, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, @biomejs/biome, vitest, jsdom, @testing-library/react, @vitejs/plugin-react, vite-tsconfig-paths, mongodb-memory-server, @electric-sql/pglite, @google/design.md (dev).
- [ ] **Step 2:** Run `bunx @biomejs/biome check references` (no-op for md) and proofread for em dashes: `grep -n '—' references/*.md`. Expected: no output.
- [ ] **Step 3:** Commit `docs: house rules references`.

### Task 3: Architecture rules

**Files:**

- Create: `templates/stack/tests/architecture/rules.ts`, `templates/stack/tests/architecture/architecture.test.ts`, `tests/rules.test.ts`, `tests/fixtures/{good,extra-top-level,colocated-test,missing-header,bad-whererun,unlisted-dep}/...`

**Interfaces:**

- Produces (in `rules.ts`, all pure, no Vitest import):
  - `type Violation = { rule: string; path: string; message: string }`
  - `checkFolderMap(root: string): Violation[]`
  - `checkNoColocatedTests(root: string): Violation[]`
  - `checkFileHeaders(root: string, dirs?: string[]): Violation[]` (default `["src", "tests"]`, files `.ts`/`.tsx`)
  - `checkDependencies(root: string, allowed: string[]): Violation[]`
  - `parseAllowedDeps(markdown: string): string[]` (reads first-column backticked names)
- `architecture.test.ts` calls each with `process.cwd()` and `expect(violations).toEqual([])`; allowed list comes from `docs/dependencies.md` in the app (copied by Task 5).

- [ ] **Step 1: Write failing tests** in `tests/rules.test.ts`:

```ts
const fx = (n: string) => path.join(__dirname, "fixtures", n);
test("good app passes all rules", () => {
  expect(checkFolderMap(fx("good"))).toEqual([]);
  expect(checkNoColocatedTests(fx("good"))).toEqual([]);
  expect(checkFileHeaders(fx("good"))).toEqual([]);
});
test("flags extra top-level src entry", () => {
  expect(checkFolderMap(fx("extra-top-level")).map((v) => v.path)).toEqual([
    "src/styles",
  ]);
});
test("flags colocated test", () => {
  expect(checkNoColocatedTests(fx("colocated-test"))[0].path).toBe(
    "src/lib/env.test.ts",
  );
});
test("flags missing header", () => {
  expect(checkFileHeaders(fx("missing-header"))[0].rule).toBe("file-header");
});
test("rejects bad whererun", () => {
  expect(checkFileHeaders(fx("bad-whererun"))[0].message).toMatch(/@whererun/);
});
test("flags unlisted dependency", () => {
  expect(
    checkDependencies(fx("unlisted-dep"), ["next"]).map((v) => v.path),
  ).toEqual(["lodash"]);
});
test("parses allowed deps table", () => {
  expect(
    parseAllowedDeps("| `next` | runtime | x |\n| `zod` | runtime | y |"),
  ).toEqual(["next", "zod"]);
});
```

- [ ] **Step 2:** Run `bunx vitest run tests/rules.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Create fixtures (each a minimal `src/` tree and `package.json`) and implement `rules.ts` with `node:fs` only. Header check: first comment block contains all five tags; `@whererun` matches `/^\[(SERVER|CLIENT|SHARED)\]$/`.
- [ ] **Step 4:** Run the same command. Expected: 7 passed.
- [ ] **Step 5:** Commit `feat: architecture rules`.

### Task 4: Governance skill and templates

**Files:**

- Create: `scripts/render.ts`, `tests/render.test.ts`, `templates/governance/{AGENTS.md,CLAUDE.md,README.md,CONTRIBUTING.md,CONTRIBUTORS.md,CODE_OF_CONDUCT.md,SECURITY.md,CHANGELOG.md,LICENSE.mit,LICENSE.proprietary,.editorconfig,.gitignore,.env.example,.commitlintrc.json}`, `templates/governance/.github/{workflows/ci.yml,workflows/commitlint.yml,pull_request_template.md,ISSUE_TEMPLATE/bug.yml,ISSUE_TEMPLATE/feature.yml,dependabot.yml,CODEOWNERS}`, `skills/dashboard-governance/SKILL.md`

**Interfaces:**

- Produces: `renderTemplates(srcDir: string, outDir: string, vars: { name: string; description: string; year: string; visibility: "public" | "private" }): string[]` (returns written paths; throws if any target exists; copies `LICENSE.mit` as `LICENSE` when public, `LICENSE.proprietary` when private; replaces `{{name}}`, `{{description}}`, `{{year}}`). CLI: `bun scripts/render.ts <src> <out> --name --description --visibility`.
- `ci.yml` runs: `bun install --frozen-lockfile`, `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build` (later releases append `design.md lint`).
- `AGENTS.md` template embeds the folder map, header rules, dependency rule, and "run `bun run check` before claiming done".

- [ ] **Step 1: Failing tests** in `tests/render.test.ts`: `"public gets MIT"` (LICENSE contains `MIT License`), `"private gets proprietary"` (LICENSE contains `All rights reserved`, not `MIT`), `"replaces placeholders"` (README has the name, no `{{`), `"refuses to overwrite"` (pre-existing README makes it throw `/exists/`).
- [ ] **Step 2:** Run `bunx vitest run tests/render.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Write templates and implement `render.ts`.
- [ ] **Step 4:** Run it. Expected: 4 passed.
- [ ] **Step 5:** Write `SKILL.md`: frontmatter `name: dashboard-governance`, description triggering on "new dashboard repo", "set up governance", "add license/agents.md". Steps: (1) stop if target is non-empty and ask; (2) ask name, one-line description, public or private; (3) run the render CLI from `${CLAUDE_PLUGIN_ROOT}`; (4) `git init -b main`, first commit; (5) ask before `gh repo create` (private default). Never pin versions.
- [ ] **Step 6:** Commit `feat: dashboard-governance skill`.

### Task 5: Stack skill and templates

**Files:**

- Create: `templates/stack/{biome.json,vitest.config.ts,tsconfig.patch.json}`, `templates/stack/tests/_helpers/setup.ts`, `templates/stack/src/lib/env.ts`, `templates/stack/tests/lib/env.test.ts`, `templates/stack/src/{components,constants,utils}/.gitkeep`, `skills/dashboard-stack/SKILL.md`

**Interfaces:**

- Consumes: `rules.ts`, `architecture.test.ts` (Task 3), `references/dependencies.md` (copied to app `docs/dependencies.md`).
- Produces: `env` export from `src/lib/env.ts`: `export const env = parseEnv(process.env)`, `parseEnv(source: Record<string, string | undefined>): Env` with zod schema `{ NODE_ENV: enum(development,test,production), APP_URL: url }`; throws listing every bad key. App scripts: `dev`, `build`, `start`, `lint` (`biome check .`), `format` (`biome format --write .`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `check` (lint && typecheck && test && build).

- [ ] **Step 1: Failing test** `templates/stack/tests/lib/env.test.ts`: `"parses valid env"`, `"throws naming every bad key"` (`{NODE_ENV:"x"}` throws matching both `/NODE_ENV/` and `/APP_URL/`). It runs inside the generated app in Task 6.
- [ ] **Step 2:** Write the templates. `vitest.config.ts`: `include: ["tests/**/*.test.{ts,tsx}"]`, environment `jsdom` for `tests/components/**`, `node` otherwise, alias `@` to `src`. `biome.json`: recommended rules, formatter on, ignore `.next`.
- [ ] **Step 3:** Write `SKILL.md` (`name: dashboard-stack`). Modes: **new** and **audit**. New mode steps, in this order:
  1. Stop if target is non-empty except governance files from stage 1.
  2. `bun --version`; if missing, print `curl -fsSL https://bun.sh/install | bash` and stop. Resolve latest of next, react, tailwindcss, @biomejs/biome, vitest with `bun pm view <pkg> version` and print them.
  3. Fetch current `create-next-app` flags via Context7, then `bun create next-app@latest . --ts --tailwind --app --src-dir --use-bun --no-eslint --import-alias "@/*" --yes` (adjust flags to what Context7 shows).
  4. Remove any ESLint or Prettier files; copy `templates/stack/` and `references/dependencies.md` to `docs/dependencies.md`; add `@file` headers to generated `src/` files.
  5. `bun add -d @biomejs/biome vitest jsdom @testing-library/react @vitejs/plugin-react vite-tsconfig-paths`, `bun add zod`; set `packageManager` to the installed Bun; write scripts.
  6. Run `bun run check`. Fix until it passes. Anything fixed that a template should have prevented goes into the final report as "template drift".
     Audit mode: compare an existing app against the rules (run the architecture tests copied to a temp dir) and versions; report, propose moves, change nothing without approval.
- [ ] **Step 4:** Commit `feat: dashboard-stack skill`.

### Task 6: End-to-end verification (no release)

**Files:**

- Modify: `CHANGELOG.md`, `.claude-plugin/plugin.json` (version stays `0.1.0`)

- [ ] **Step 1:** In a scratch empty folder, load the plugin with `claude --plugin-dir <repo>` and run the governance skill (public), then the stack skill.
- [ ] **Step 2:** Run `bun run check` in the generated app. Expected: Biome clean, typecheck clean, Vitest passes (env tests + 4 architecture tests), `next build` succeeds.
- [ ] **Step 3:** Confirm: `ls src` shows only allowed entries; `ls` shows LICENSE, AGENTS.md, CONTRIBUTORS.md, `.github/workflows/ci.yml`; no `eslint.config.*`.
- [ ] **Step 4:** Fix any template drift found, rerun from Step 1 until clean.
- [ ] **Step 5:** CHANGELOG entries stay under `## [Unreleased]`. Commit and push to `main`. No tag, no GitHub release: David will release after the UI/UX skills land.
