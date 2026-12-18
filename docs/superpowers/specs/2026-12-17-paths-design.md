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
