# Contributing

Thanks for helping. Read [AGENTS.md](AGENTS.md) first; the rules there apply to people too.

## Run the plugin gate

From the repo root:

```
bun install
bun run check
```

`check` runs Biome over the repo, then Vitest over `tests/`: the scripts (`scripts/render.ts`, `scripts/audit.ts`) and every architecture rule against the fixtures in `tests/fixtures/`. It must pass before you open a pull request.

## Scaffold a test app

Template code is real code, so test it inside a generated app, not only in this repo.

```
bun run e2e postgres-coolify --out <empty folder>
```

This builds a new app with the commands in `skills/dashboard-stack/SKILL.md`, then runs its audit, lint, typecheck, tests with coverage, and build. The other pairs are `mongo-coolify`, `d1-cloudflare` and `postgres-cloudflare`. The app is in `<empty folder>/app` and each step's output in `<empty folder>/logs`. CI runs all four on every pull request, and weekly, because skills install the latest packages. It does not run an agent, so it does not check whether a skill triggers or how well its prose reads.

To work in an app by hand instead:

1. In an empty folder, open Claude Code with the plugin installed and ask for a dashboard. Pick a data tier and target (`postgres` + `coolify` is the quickest). `dashboard-start` runs governance, the stack, data and target layers in order.
2. To re-render one layer by hand, run the renderer the skills use:

   ```
   bun scripts/render.ts templates/<layer> <app folder> --name <app> --description "<one line>" --visibility public \
     --owner "<your name>" --github <handle>
   ```

   It writes nothing if any file it would create already exists. The data layers replace a few stack files: add `--over templates/stack` for those, which replaces a file only if nobody has edited it. Template paths map to app paths: `templates/stack/X` becomes `X`, `templates/data/common/X` and `templates/data/<tier>/X` become `X`, `templates/target/<target>/X` becomes `X`.
3. In the app, run the app gate: `bun run typecheck && bun run lint && bun run test`, then `bun run build`. MongoDB tests download a `mongod` binary once; set `MONGOMS_DOWNLOAD_DIR` to keep it outside the app.
4. For layout, accessibility and speed, run `bun run bench:mobile`, `bench:a11y`, `bench:speed` and `bench:pseudo`. Builds and benches need only dummy env values: `BETTER_AUTH_SECRET` (32 characters), `APP_URL`, `DATABASE_URL` and, on Coolify, `REDIS_URL`.

When you change a template file in the app, copy the change back into `templates/` by hand. Templates keep `{{owner}}`, `{{github}}` and `{{created}}` placeholders in their file headers; never copy an app's filled-in header back.

## Keep private projects out

This repo is public. If you turned notes on, run this once in your checkout:

```
git config core.hooksPath .githooks
```

Every push is then checked for the names on your private list, in the files, the history and the commit messages, and stops if it finds one. `tests/published.test.ts` checks for everyone that no planning docs or home folder paths are committed.

## Code rules

- Arrow functions only. Never the `function` keyword.
- Every new file starts with the header from [`references/file-headers.md`](references/file-headers.md) (`@file`, `@author`, `@created`, `@description`, `@whererun`), and every export has JSDoc.
- User-facing text lives in `messages/<locale>/`, never as JSX literals.
- No version pins in skills or templates. Skills resolve "latest" at run time.
- New dependencies need the maintainer's OK first. See [`references/dependencies.md`](references/dependencies.md).
- Test behaviour that can break. No tests for markup, styling or trivial helpers. A bug fix comes with a test that fails before the fix.
- Change a template together with its test or fixture.
- Prose: plain and concrete, sentence case, no em dashes.

## Pull requests

With the plugin installed, "contribute my fix to dashboard-designs" runs the `dashboard-learn` skill, which does the steps below with you. Not ready to write the fix? An issue with a way to reproduce the problem is just as welcome.

1. Branch from `main`. Use [Conventional Commits](https://www.conventionalcommits.org/).
2. Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for any template or skill change.
3. Describe the problem the change fixes in a real dashboard, and paste the gate output.

Security issues go through [SECURITY.md](SECURITY.md), not a public issue.
