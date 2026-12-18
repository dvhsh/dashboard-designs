# Entry paths: create, improve, port: design

Date: 2026-12-17 · Branch: `feat/dashboard-paths` · Plugin level · Goal: `docs/superpowers/goal.md` phase 9

## Intent

The plugin assumed an empty folder. People also bring a dashboard that mostly works and needs bringing up to standard. They bring one on a different stack that needs moving across. Each needs a different workflow, and the wrong one wastes weeks: an app gets rewritten that only needed fixes, or one gets patched that should have been ported.

## Decided

- `scripts/audit.ts` (Bun) does two things:
  - `choosePath` gives create (no `package.json`), improve (Next with `src/app` and Tailwind) or port, with the reasons it found: no Next, another framework, router or UI kit, the pages router, or no Tailwind.
  - `auditApp` runs 26 of the stack's architecture rules against the app and ranks the findings in four tiers: access and safety, bugs, code health, then looks. Each finding names the skill that fixes it. A rule that cannot run on the app is skipped.
- Three skills:
  - `dashboard-start` is the router and runs first.
  - `dashboard-improve` audits, plans in `docs/improve/plan.md`, then adopts one skill at a time behind allowlists that only shrink.
  - `dashboard-port` inventories the old app, maps it to the plugin, scaffolds, moves features in order, and switches only after `docs/port/parity.md` is complete.
- The README gains a "Start here" section.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | A script for detection and audit, plus guidance skills | Deterministic and tested. The judgment-heavy steps stay with the agent and the person. |
| B | Skills only | No repeatable audit, and different runs rank differently. |
| C | Automated codemods for porting | Brittle across stacks. A port is a human-reviewed rebuild by design. |

## Tests

- `tests/scripts/audit.test.ts`:
  - The three paths and their reasons, including the pages router.
  - Ranking is ordered by tier, with skill names.
- Real apps:
  - The scratch e2e app comes out improve, with no findings.
  - The ANPR dashboard comes out improve, with tier-1 findings for cache scope, live regions and focus.
  - The ANPR API (Express) comes out port.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- Critical: rules read only `src/`, so an App Router at the root showed an empty table, which looked clean. Such apps are now read through a `src` view, with paths mapped back, and the reason says how to move (`App Router at app/ (no src/): move it to src/app`).
- Critical: a rule that threw was silently skipped. `runAudit` returns `skipped`, and the report lists "Rules not run".
- An invalid `package.json` crashed the CLI. It is now a port reason.
- Monorepos were called create or port. They are now `monorepo`, which lists the apps, and the CLI audits each one.
- Tailwind through `@tailwindcss/*` now counts.
- A bare `npm init` or `bun init` with no code now gives create.
- On a port, only stack-independent rules run. Cache scope moves to tier 3 under `dashboard-stack`, since it checks the house's `CacheScope` type.
- In the skills:
  - Improve fixes are mechanical and keep the behaviour. Tiers 3 and 4 are fixed when a file is touched anyway, and `tests/architecture/` is created when it is missing.
  - The port skill gains backup, idempotent migration with counts and checksums, a written rollback plan, a URL map with `308` for API paths, a redirects column, and "in an empty folder".
- Minor, fixed:
  - Frameworks are no longer listed twice (nuxt hides vue).
  - React Router v7 framework mode is detected, and Express no longer forces a port.
  - The script says "Bun".
  - The CHANGELOG says `src/app`.

Rulings on the rest:

- Every rule walks the tree on its own. Fine for typical apps, and the walk already skips `node_modules`, `.next` and `coverage`. Memoising belongs with the architecture rules' own file helpers.
- `${CLAUDE_PLUGIN_ROOT}` is the plugin's documented root variable for skills.

No deferred minors.

