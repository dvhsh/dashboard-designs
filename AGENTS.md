# AGENTS.md

Rules for agents working on this plugin repo.

## What this is

A Claude Code plugin. Skills in `skills/` copy files from `templates/` into a dashboard app and follow the house rules in `references/`. The design is `docs/superpowers/specs/2026-12-16-dashboard-framework-design.md`.

## Layout

- `skills/<name>/SKILL.md`: one skill per stage or feature area.
- `templates/<stage>/`: files copied into apps. They are real code and must pass the gates of a generated app.
- `references/`: house rules every skill reads (file headers, folder map, dependencies).
- `.claude/skills/dashboard-learn/`: turns notes from real use into fixes. For this repo only; it does not ship with the plugin.
- `scripts/`: helpers skills run with `bun ${CLAUDE_PLUGIN_ROOT}/scripts/<file>.ts`.
- `tests/`: tests for `scripts/` and for the architecture rules, against `tests/fixtures/`.

## Rules

- Never pin a version number in a skill or template. Skills resolve "latest" at run time and read docs through Context7. The one exception is a minimum version that fixes a security advisory, with the advisory ID beside it.
- Every template change gets a line under `## [Unreleased]` in CHANGELOG.md.
- New dependencies, in this repo or in templates, need David's OK. See `references/dependencies.md`.
- No em dashes in prose.
- This repo is public. Never name or describe a private app in code, tests, commits or pull requests. Where notes are on, run `bun scripts/notes.ts scan` before pushing.
- Run `bun run check` before saying work is done. After a change to `templates/`, `scripts/` or `skills/dashboard-stack`, also run `bun run e2e <pair>` for each pair it affects: `check` does not run the template tests.
