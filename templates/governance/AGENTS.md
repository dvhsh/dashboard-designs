# AGENTS.md

Rules for agents and people working on {{name}}.

## What this is

{{description}}

Stack: Bun, Next.js (App Router), React, Tailwind CSS, TypeScript. Biome for lint and format, Vitest for tests. Built with the `dashboard-designs` Claude Code plugin; its house rules are copied below so this repo stands alone.

## Before you say it is done

Run `bun run check` (lint, typecheck, tests, build). It must pass.

## Folder map

Only these entries live directly in `src/`:

- `app/`: routes, layouts, route handlers. No business logic.
- `components/`: `ui/` for shadcn primitives only, `shared/` for building blocks used by two or more features, otherwise one folder per feature.
- `lib/`: server and shared logic, one folder per concern.
- `constants/`: plain values (permissions, cache profiles, shortcuts).
- `utils/`: small pure helpers with no app knowledge.
- `hooks/`, `types/`: optional.
- `instrumentation.ts`, `proxy.ts`.

`lib` never imports from `app` or `components`.

## Tests

Tests live in `tests/`, mirroring `src/`. Never put a test next to source. `tests/architecture/` checks these rules; do not weaken it to make a change pass.

Test behaviour that can break. No tests for markup or styling.

## File headers and JSDoc

Every `.ts`/`.tsx` file in `src/` and `tests/` opens with:

```ts
/**
 * @file name.ts
 * @author {{owner}} (@{{github}})
 * @created YYYY-MM-DD
 * @description One line on what this file owns.
 * @whererun [SERVER|CLIENT|SHARED]
 */
```

Every export has JSDoc. Comments explain why, not what.

## Dependencies

Approved packages are listed in `docs/dependencies.md`. Build in-house first. A new package needs the owner's OK, and the architecture test fails until it is on the list. Install latest; never downgrade to match old docs. Check current docs through Context7 before using a library API.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/). Every user-visible change gets a line under `## [Unreleased]` in CHANGELOG.md.
