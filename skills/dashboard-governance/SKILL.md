---
name: dashboard-governance
description: Use when starting a new dashboard repo or adding governance to one - LICENSE, AGENTS.md, CLAUDE.md, CONTRIBUTING, CONTRIBUTORS, CODE_OF_CONDUCT, SECURITY, CHANGELOG, .github CI, commitlint, PR and issue templates, dependabot, CODEOWNERS. Stage 1 of the dashboard-designs flow; runs before dashboard-stack. Triggers on "new dashboard", "set up the repo", "add governance", "add a license / agents.md".
---

# dashboard-governance

Stage 1. Every dashboard repo, private or public, gets full governance before any code. Private repos are not an exception: they still get a licence (proprietary), AGENTS.md, CONTRIBUTORS.md and CI.

## Steps

1. **Check the target folder.** Run `ls -A`. If it has anything other than `.git`, stop and ask whether to continue there. Never overwrite a file. The render script refuses and writes nothing if any target already exists; if it reports clashes, show them and ask.
2. **Ask four things** in one message, unless the user already said them:
   - Project name (kebab-case, used as the repo name).
   - One-line description of what the dashboard is for.
   - Public or private. Default private.
   - Owner name and GitHub handle. Default `David Heffler` and `dvhsh`.
3. **Render the templates:**

   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/render.ts" "${CLAUDE_PLUGIN_ROOT}/templates/governance" . \
     --name "<name>" --description "<description>" --visibility <public|private> \
     --owner "<owner>" --github <handle>
   ```

   The owner lands in LICENSE, CODEOWNERS, CONTRIBUTORS.md and the AGENTS.md header example. Public gets MIT; private gets an all-rights-reserved notice. Both land as `LICENSE`.
4. **Git.** If there is no `.git`, run `git init -b main`. Do not commit yet when the stack stage comes next; the stack skill makes the first commit so it includes a working app.
5. **GitHub.** Ask before creating a remote repo. Creating one is outward-facing. When approved: `gh repo create <owner>/<name> --private|--public --source . --description "<description>"`. Push only after the first commit exists.
6. **Hand off** to `dashboard-stack` when running the full flow.

## What it writes

| File | Notes |
|---|---|
| `LICENSE` | MIT or proprietary |
| `AGENTS.md`, `CLAUDE.md` | House rules; `CLAUDE.md` is only `@AGENTS.md` |
| `README.md`, `CONTRIBUTING.md`, `CONTRIBUTORS.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md` | |
| `THREAT-MODEL.md` | Principals, assets, accepted risks and per-surface invariants; updated with every new route, role, secret or public path |
| `.github/workflows/ci.yml` | install, lint, typecheck, test, build |
| `.github/workflows/commitlint.yml`, `.commitlintrc.json` | Conventional Commits on PRs |
| `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/` | |
| `.github/dependabot.yml`, `.github/CODEOWNERS` | |
| `.editorconfig`, `.gitignore`, `.env.example` | |

## After rendering

- For a private repo, the stack stage adds `"license": "UNLICENSED"` to `package.json`.
- Do not edit AGENTS.md rules to fit a project. Add project-specific rules in a new `## Project rules` section at the end.
