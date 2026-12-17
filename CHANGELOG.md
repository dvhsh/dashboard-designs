# Changelog

All notable changes to this plugin are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Plugin manifest and single-plugin marketplace.
- `dashboard-governance` skill and templates (licence by visibility, AGENTS.md, CI, commitlint, dependabot, CODEOWNERS).
- `scripts/render.ts` template renderer that never overwrites.
- House rules in `references/` and architecture rules in `templates/stack/tests/architecture/`.
- `dashboard-stack` skill and templates: env parsing, Vitest projects, separate `tests/` tree.
- Stack skill: route props declared locally (TypeScript 7), `next typegen` before typecheck.
- Templates take the owner name and GitHub handle (`--owner`, `--github`).
- Architecture rules: ESLint/Prettier config files, header-after-directive message, `@created` date format.
- Dependabot (bun + GitHub Actions, weekly) is part of every governed repo.
