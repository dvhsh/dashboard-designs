---
name: dashboard-stack
description: Use when scaffolding a new dashboard app, or auditing an existing one, on the house stack - latest Bun, Next.js (App Router), React, Tailwind CSS, TypeScript, Biome, Vitest, zod env - in the src/ layout (src/app, src/components, src/lib, src/constants, src/utils) with a separate tests/ tree and architecture tests. Stage 2 of the dashboard-designs flow, after dashboard-governance. Triggers on "set up the stack", "new next app", "scaffold the dashboard", "upgrade the stack", "audit the stack".
---

# dashboard-stack

Stage 2. Turns a governed folder (stage 1) into a Next.js app that passes `bun run check`. No UI work happens here: the page stays a placeholder until the design stage.

House rules live in `${CLAUDE_PLUGIN_ROOT}/references/`. Read `folder-map.md`, `file-headers.md` and `dependencies.md` before writing anything.

Never write a version number from memory. Resolve latest with `bun info <pkg> version`. Before using any library API, fetch its current docs through Context7.

## Mode: new

Run the steps in this order. Each one names its check.

1. **Preflight.** `bun --version`. If Bun is missing, tell the user to run `curl -fsSL https://bun.sh/install | bash` and stop. If it is older than `bun info bun version`, tell the user to run `bun upgrade` and stop: old Bun fails later inside `create-next-app` with errors that do not name the cause. Print the latest versions of `next`, `react`, `tailwindcss`, `@biomejs/biome`, `vitest`, `typescript` from `bun info <pkg> version`. The folder may hold only stage 1 governance files and `.git`; anything else, stop and ask. Ask the user two questions, in order: **MongoDB, Postgres or D1?**, then **Coolify (Docker) or Cloudflare (Workers)?** Valid pairs: mongo + coolify, postgres + coolify, postgres + cloudflare (through Hyperdrive), d1 + cloudflare. Any other pair: say why (the MongoDB driver is unreliable on Workers; D1 exists only on Cloudflare) and ask again. Feature code does not depend on either answer; only the adapter and the target files do.

2. **Scaffold in a side folder.** `create-next-app` refuses a non-empty folder, so scaffold next to it and merge:

   ```bash
   mkdir -p .scaffold
   bunx create-next-app@latest .scaffold/<name> --ts --tailwind --app --src-dir --use-bun \
     --biome --empty --import-alias "@/*" --disable-git --no-agent-feedback --yes
   ```

   If this fails, `rm -rf .scaffold` before retrying. Run `bunx create-next-app@latest --help` first. If a flag is gone or renamed, adapt and note it as drift in the final report.

3. **Merge.** Keep governance files; take everything else from the scaffold:

   ```bash
   rm -rf .scaffold/<name>/node_modules .scaffold/<name>/.next
   rsync -a --ignore-existing .scaffold/<name>/ ./
   ```

   `AGENTS.md` and `README.md` already exist, so the scaffold's copies are skipped. Next.js re-adds its agent-rules block to `AGENTS.md` on `next dev`; add it now so the tree stays clean: append every `<!-- BEGIN:nextjs-... -->` to `<!-- END:nextjs-... -->` block from `.scaffold/<name>/AGENTS.md` to the end of `AGENTS.md` under a `## Next.js agent rules` heading. Then `rm -rf .scaffold`. The scaffold sits in `.scaffold/<name>` because npm names cannot start with a dot; that also gives `package.json` the right name.

4. **Upgrade to latest.** create-next-app pins some tools behind latest (Biome, `@types/node`, TypeScript). Run:

   ```bash
   bun add next@latest react@latest react-dom@latest zod@latest web-vitals@latest motion@latest \
     @tanstack/react-query@latest @tanstack/react-virtual@latest cmdk@latest recharts@latest \
     @next/mdx@latest @mdx-js/loader@latest @mdx-js/react@latest @shikijs/rehype@latest shiki@latest next-intl@latest react-aria-components@latest @internationalized/date@latest
   bun add -d @biomejs/biome@latest typescript@latest @types/node@latest @types/react@latest \
     @types/react-dom@latest tailwindcss@latest @tailwindcss/turbopack@latest vitest@latest jsdom@latest @vitest/coverage-v8@latest \
     playwright@latest axe-core@latest @types/mdx@latest
   bunx biome migrate --write
   ```

   Keep the scaffold's `packageManager` field (`bun@<installed>`). For a private repo, set `"license": "UNLICENSED"`.

5. **Copy the stack templates** (never overwrites; it stops and lists clashes). The house `biome.json`, `next.config.ts` and `src/app/globals.css` replace the scaffold's, so remove those first:

   ```bash
   rm biome.json next.config.ts src/app/globals.css
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/render.ts" "${CLAUDE_PLUGIN_ROOT}/templates/stack" . \
     --name "<name>" --description "<description>" --visibility <public|private> \
     --owner "<owner>" --github <handle>
   mkdir -p docs && cp "${CLAUDE_PLUGIN_ROOT}/references/dependencies.md" docs/dependencies.md
   ```

   This adds `biome.json` (strict house config), `vitest.config.ts` (with the coverage floor), `tests/_helpers/setup.ts`, `tests/lib/env.test.ts`, `tests/architecture/` (`rules/`, `config.ts`, `architecture.test.ts`), `src/lib/env.ts`, the server edge (`src/lib/errors.ts`, `src/lib/kv.ts`, `src/lib/http/` for responses, JSON bodies, cross-site guard, client IP, rate limiter and bearer guard, `src/utils/safe-next.ts`) with their tests, the structural route files (`loading.tsx`, `not-found.tsx`, `error.tsx`, `global-error.tsx`), the design tokens (`src/app/globals.css`, `src/app/theme.css`) and shared surfaces (`surface`, `card`, `skeleton`, `card-skeleton`, `route-skeleton` in `src/components/shared/`; rules in the `dashboard-design` skill), motion tokens (`src/constants/motion.ts`) and components (`src/components/shared/motion/`, `theme-script`; rules in the `dashboard-motion` skill), the performance layer (`src/constants/performance.ts`, `src/lib/query/`, `query-provider`, `prefetched`, `search-box`, `virtual-list`, `prefetch-link`, `img`, `src/app/fonts.ts`, `GET /api/search` and `GET /api/activity`; rules in the `dashboard-performance` skill), the command layer (`src/constants/shortcuts.ts`, `nav.ts`, `commands.ts`, `src/lib/command/`, `use-shortcut`, `command-actions-provider`, `command-palette`, `command-button`, `shortcut-sheet`, `GET /api/command-search`; rules in the `dashboard-commands` skill), the data-view layer (`src/constants/data-views.ts`, `src/lib/data-views/`, `src/components/ui/table.tsx`, `use-url-params`, `data-table`, `virtual-table-body`, `offset-pager`, `cursor-pager`, `empty-message`, `table-skeleton`, `GET /api/records`; rules in the `dashboard-data-views` skill), the feedback layer (`src/constants/feedback.ts`, `src/lib/feedback/`, `announcer-region`, `motion/toaster`, `motion/toast-item`, `use-undo-toast`, `src/components/ui/dialog.tsx`, `danger-dialog`, `pending-button`, `DELETE /api/records/[id]`, `POST /api/records/reset`; rules in the `dashboard-feedback` skill), the mobile layer (`src/constants/mobile.ts`, `app-shell`, `nav-list`, `nav-drawer`, `src/app/[locale]/(dashboard)/layout.tsx`, `motion/sheet`, `motion/sheet-panel`, and `bench/` with `mobile/`, `a11y/`, `speed/` and `lib/`; rules in the `dashboard-mobile` skill), the chart layer (`src/constants/charts.ts`, `src/lib/charts/`, `src/components/shared/charts/`, `overview-traffic`; rules in the `dashboard-charts` skill), the streaming layer (`src/constants/streaming.ts`, `src/lib/streaming/`, `stream-status`, `GET /api/activity/stream`; rules in the `dashboard-streaming` skill), the governance layer (`src/lib/cache/cache-scope.ts`, `PARENT_LINKED` in `nav.ts`; rules in the `dashboard-governance` skill), the link preview (`src/app/opengraph-image.tsx`; rules in the `dashboard-polish` skill), the default-pages check (`tests/architecture/rules/pages.ts`; rules in the `dashboard-pages` skill), sample `/overview` and `/records` pages, and `.gitkeep` in `src/constants`.

   It also adds security and deploy: `next.config.ts` (standalone output, Cache Components, the security headers on every path, `BUILD_VERSION` from `SOURCE_COMMIT`), `src/constants/security-headers.ts` (one static CSP: nonces would break prerendering), the PWA (`src/app/manifest.ts`, `src/app/sw.js/route.ts`, `src/app/icon.svg`, `src/lib/pwa/service-worker.ts`, `src/constants/pwa.ts`, `ServiceWorkerRegister`). Deploy files come with the target in step 6b.

   Allowlists live in `tests/architecture/config.ts`. Never add an entry to get a check green: fix the code. An entry needs a reason a reviewer would accept.

6. **Database layer.** Render the shared data layer, then the adapter for the chosen database (`mongo`, `postgres` or `d1`). These layers replace a few files the stack ships as placeholders (`src/proxy.ts`, `src/i18n/data-messages.ts` and others). `--over` allows that only while a file is still exactly as the stack layer rendered it, so pass the same values as in step 5, and run this before any formatting:

   ```bash
   for dir in common <mongo|postgres|d1>; do
     bun "${CLAUDE_PLUGIN_ROOT}/scripts/render.ts" "${CLAUDE_PLUGIN_ROOT}/templates/data/$dir" . \
       --name "<name>" --description "<description>" --visibility <public|private> \
       --owner "<owner>" --github <handle> \
       --over "${CLAUDE_PLUGIN_ROOT}/templates/stack"
   done
   ```

   Then install auth, the driver and its in-memory test database:

   - Both: `bun add better-auth@latest @better-auth/api-key@latest @better-auth/passkey@latest uqr@latest resend@latest @react-email/components@latest`. Then add `"overrides": { "domutils": "^4.1.0" }` to `package.json` and run `bun install`: React Email's HTML-to-text step pulls an older domutils with a high advisory (GHSA-42h4-gpjh-8xhf). Drop it once `bun audit` is clean without it.

   - MongoDB: `bun add mongodb@latest && bun add -d mongodb-memory-server@latest`
   - Postgres: `bun add pg@latest && bun add -d @types/pg@latest @electric-sql/pglite@latest`
   - D1: nothing extra. Its tests run on Miniflare's D1 through `wrangler` (installed in step 6c).

   This adds `src/lib/db/` (`types.ts` with the `Db` and `Repo` interface, `index.ts` with `getDb()`, `retry.ts`, `adapter.ts`, `collections/` with the audit log), `src/utils/id.ts` (UUIDv7), and tests: a shared repository contract every adapter must pass (`tests/_helpers/db-contract.ts`) and `tests/_helpers/test-db.ts` for an in-memory database. Feature code only ever uses `getDb()` and `Repo`; the `db-driver-isolation` rule fails any other file that imports a driver. Postgres stores each collection as a `jsonb` document table and D1 as a JSON text table, so the adapters behave the same and swapping is one file. D1 has no interactive transactions: `transaction()` queues its writes and runs them as one atomic `batch()`, so reads inside a transaction see the data from before it. MongoDB transactions need a replica set (Atlas, or `mongod --replSet` locally).

   It also adds auth on better-auth: `src/lib/auth/` (`permissions.ts` with the one statement, the roles and `can()`; `auth.ts` with `getAuth()`; `session.ts` with `requireUser`, `requirePageUser` and `requestActor` (React `cache()`, so the layout checks and the page share one session read per request; there is deliberately no session cookie cache, so a revoked session ends at once); `keys.ts` for scoped service keys), mail in `src/lib/mail/` and `src/emails/` (Resend by default, logged in dev; see `dashboard-email`), `src/lib/action.ts` (server action wrapper returning `ActionResult<T>`), `src/lib/http/define-route.ts` (route wrapper: cross-site, actor, permission, rate limit, body) and `src/app/api/auth/[...all]/route.ts`. Every permission check goes through `can()`. On Postgres and D1, better-auth's tables are created on first use. It also adds the default pages (`/sign-in`, `/register`, `/invite`, `/settings`, `/settings/security`) with `src/lib/auth/invites.ts` and `forms.ts`; better-auth's public sign-up is off, the first account becomes admin, and everyone after needs an invite (rules in the `dashboard-pages` skill).

   Observability comes in two parts. The stack templates add `src/instrumentation.ts` (env parsed at boot, report-only process guards, `onRequestError`), `src/lib/observability/` (`reportError`, request ids, redaction, browser senders, and the `Logger` and `Metrics` types the target implements) and `GET /api/health` (liveness, no upstream calls). The data layer adds `POST /api/client-error`, `POST /api/vitals`, `GET /api/ready` (database and cache) on both targets. The data layer also adds `src/proxy.ts`: a page visit without a session cookie goes to `/sign-in?next=`. It never verifies the cookie, so pages still call `requirePageUser`. Add a path to `src/lib/auth/public-paths.ts` only with a reason. `compose.yaml` (mongo and postgres) runs the database locally and the app with Redis on Coolify. Every `defineRoute` response carries `x-request-id`; give each route a `name` so metrics group by it, never by path. Log through `logger` or `reportError`, never `console`.

6b. **Deploy target.** Render the target layer for the chosen target (`coolify` or `cloudflare`). It never overwrites a stack or data file:

   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/render.ts" "${CLAUDE_PLUGIN_ROOT}/templates/target/<coolify|cloudflare>" . \
     --name "<name>" --description "<description>" --visibility <public|private> \
     --owner "<owner>" --github <handle>
   ```

   - Coolify: `Dockerfile` with `.dockerignore` (Bun builds, Node runs the standalone server as `node`, HEALTHCHECK on `/api/health`), the pino logger, the Prometheus registry and `GET /api/metrics` (API keys with `metrics:read`), Redis-backed `getKv()` in `src/lib/kv-store.ts`, `databaseUrl()` from `DATABASE_URL`, and disk `storage` under `STORAGE_DIR` (bodies in `data/`, content types in `meta/`, symlinks never followed). Install `bun add pino@latest redis@latest && bun add -d pino-pretty@latest`. Env it reads: `LOG_LEVEL` (pino level, default `info`), `TRUST_REQUEST_ID` (`true` only when the proxy sets `x-request-id`; otherwise each request gets a fresh id) and `TRUSTED_IP_HEADER` (the one header `clientIp` trusts, default `x-real-ip`). All three are in `.env.example`.
   - Cloudflare: see step 6c.

6c. **Cloudflare target.** The layer adds `wrangler.jsonc` (bindings `KV`, `BUCKET`, `METRICS`, `AI`), `open-next.config.ts`, `.dev.vars.example`, `public/_headers` (Workers Static Assets serves `_next/static` before the Worker runs, so these files get the security headers and a one-year cache from it, not from `next.config.ts`; keep it equal to `securityHeaders(false)` less the CSP, which `tests/constants/security-headers.static.test.ts` checks), `src/lib/cloudflare/env.ts` (the only file that imports `@opennextjs/cloudflare`), a console JSON `logger` with the same redaction (Workers Logs collects it), Analytics Engine `metrics`, Workers KV `getKv()`, R2 `storage`, `src/lib/ai.ts` with `POST /api/ai/summarize` (permission `ai:use`), `src/lib/analytics/query.ts` and the `/admin/metrics` page (requests, error rate and p95 latency for the last day; `metrics:read`).

   ```bash
   bun add @opennextjs/cloudflare@latest && bun add -d wrangler@latest
   bunx wrangler kv namespace create KV          # put the id in wrangler.jsonc
   bunx wrangler r2 bucket create <name>-files
   ```

   - In `package.json`, add `"overrides": { "terser": "^5.51.3" }` beside the `domutils` one: OpenNext's minifier pins an older terser with a moderate advisory (GHSA-6jpm-p5cq-9q44). `bun audit` must be clean before deploy.
   - D1: `bunx wrangler d1 create <name>`, then replace the commented `d1_databases` line in `wrangler.jsonc` with the printed block (binding `DB`).
   - Postgres: `bunx wrangler hyperdrive create <name> --connection-string "<postgres url>"`, then the `hyperdrive` block (binding `HYPERDRIVE`, plus `localConnectionString` for `wrangler dev`).
   - In `next.config.ts`: import `initOpenNextCloudflareForDev` from `@opennextjs/cloudflare` and end the file with `if (dev) initOpenNextCloudflareForDev();` (dev only: the AI binding is remote, so calling it during `next build` needs a Cloudflare login). Drop `output: "standalone"` (OpenNext builds its own output). Add `images: { formats: ["image/avif", "image/webp"], loader: "custom", loaderFile: "./src/lib/images/cloudflare-loader.ts" }` (Next's optimizer does not run on Workers; the zone needs Image Transformations on). Keep `typedRoutes: true`. Set `cacheComponents: false` and remove `partialPrefetching`: on Workers, every page render with Cache Components hangs until the runtime cancels it; API routes are unaffected. Re-tested 2026-12-17 under `wrangler dev` with OpenNext 1.21: still hangs with `enableCacheInterception: false`, with the KV incremental cache, D1 tag cache and Durable Object queue overrides, with a bare root layout, and on Next 16.5.2. With Cache Components off, `"use cache"` fails the build, so shared code never uses it; see `dashboard-governance`.
   - `wrangler dev` needs a Cloudflare login for the AI binding (always remote). With several accounts, add `"account_id"` to `wrangler.jsonc`.
   - Scripts: `"cf-typegen": "wrangler types --env-interface CloudflareEnv --include-runtime=false --strict-vars=false cloudflare-env.d.ts"`, `"preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview"`, `"deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy"`, and prefix `typecheck` with `bun run cf-typegen && `. Run `bun run cf-typegen` now and after every `wrangler.jsonc` change. Workers runtime types stay out (`--include-runtime=false`): they replace the DOM `Response` types the tests rely on.
   - Secrets go through `bunx wrangler secret put <KEY>`, never `wrangler.jsonc`: `BETTER_AUTH_SECRET`, `CRON_SECRET`, `RESEND_API_KEY`, `CAPTCHA_SECRET_KEY`, `CF_ANALYTICS_TOKEN` (an API token with Account Analytics Read only). `CF_ACCOUNT_ID` may be a plain var. Locally they live in `.dev.vars` (git-ignored; copy `.dev.vars.example`).
   - Workers KV is eventually consistent and has no atomic increment, so rate limits can let a burst through; TTLs under 60 s are raised to 60 s.
   - To see what is deployed (Workers, D1, KV, R2, routes), use the Cloudflare MCP server's tools rather than the dashboard. Deploy with `bun run deploy` only when the user asks.

7. **Generated files and the root layout.** The template ships the root layout as `src/app/[locale]/layout.tsx`: html in the page's locale, metadata from `messages/en/common.json`, and every app-wide provider (theme script, motion, route progress, web vitals, service worker, query client, command palette, shortcuts, announcer, toaster). Pages live under `src/app/[locale]/` (`dashboard-i18n`). So:
   - Delete the generated `src/app/layout.tsx`. A layout above `[locale]` would stop `[locale]` being a root param, and pages would no longer prerender.
   - Move the generated `src/app/page.tsx` to `src/app/[locale]/page.tsx`. Add the house header block (`@whererun [SERVER]`, today's date), and give it `export const metadata: Metadata = { title: "Home" }` (every page needs metadata). Rewrite `export default function Home()` as `const Home = () => ...;` plus `export default Home;`, with JSDoc. Leave the markup alone, but put `{/* i18n-ignore: placeholder until the design stage */}` on the line above its text, so `i18n-jsx-text` passes until the design stage replaces the page.
   - `{{name}}` and `{{description}}` in `messages/en/common.json` become the project's name and description. Set `APP_URL` at build time on both targets: `metadataBase` is baked in.

8. **Scripts.** Set in `package.json`:

   ```json
   "lint": "biome check .",
   "format": "biome format --write .",
   "typecheck": "next typegen && tsc --noEmit",
   "test": "vitest run",
   "test:ci": "vitest run --coverage",
   "check": "bun run lint && bun run typecheck && bun run test && SKIP_ENV_VALIDATION=true bun run build",
   "bench:mobile": "bun bench/mobile/run.ts",
   "bench:a11y": "bun bench/a11y/run.ts",
   "bench:pseudo": "bun bench/pseudo/run.ts",
   "bench:speed": "bun bench/speed/run.ts",
   "bench:compare": "bun bench/speed/run.ts --compare",
   "bench": "bun run bench:mobile && bun run bench:a11y && bun run bench:compare"
   ```

   Coolify target only: `next.config.ts` sets `output: "standalone"`, where `next start` warns on every start and is not what the image runs. Set `start` to run the standalone server the way the Dockerfile does, with the static files copied in beside it:

   ```json
   "start": "cp -R .next/static .next/standalone/.next/ && (cp -R public .next/standalone/ 2>/dev/null || true) && HOSTNAME=0.0.0.0 node .next/standalone/server.js"
   ```

   It reads `PORT` (default 3000). `HOSTNAME` is pinned to `0.0.0.0`, as in the Dockerfile: bound to one host name (say `127.0.0.1`) while requests arrive for another (`localhost`), the standalone server treats the proxy's locale rewrite as external and every page redirects to itself. The Cloudflare target keeps its own `preview` and `deploy` scripts and has no `start`. The bench still runs `next start` itself, so it works on both targets.

   The bench is not part of `check`: it needs Chromium (`bunx playwright install chromium`). See the `dashboard-mobile` skill.

   Tests run in three Vitest projects: `unit`, `components` (jsdom) and `integration` (files named `*.db.test.ts`, against PGlite or one in-memory MongoDB replica set started once per run). Every project runs in `America/Los_Angeles` so UTC-only date bugs fail, and `fetch` throws in tests. Code that talks to the outside world takes a last `deps` argument with the app's defaults (clock, fetcher, Kv, `report`, metrics), as `defineRoute`, `action` and `migrateAuth` do, so tests pass fakes instead of mocking modules.

9. **Env.** `.env.example` is the reference for every key the app reads: grouped by area, each with what it does, required or optional, its default, allowed values, how to generate secrets, and whether `next build` reads it (`APP_URL`, `I18N_LOCALES`, `CAPTCHA_SITE_KEY`). Copy it to `.env.local` if missing (git-ignored). On Coolify, `compose.yaml` forwards every key and passes the build-time ones as build args; on Cloudflare, secrets live in `.dev.vars` locally (copy `.dev.vars.example`) and in `wrangler secret put` for production. Add a key to `src/lib/env.ts`, `.env.example` and `compose.yaml` together; the `env-example` architecture rule fails otherwise. `check` builds with `SKIP_ENV_VALIDATION=true`, so it passes before real values exist; a deploy build never sets it.

10. **Gate.** `bunx biome check --write .` (Biome skips Markdown), then `bun run check`. Fix until it passes. Never weaken `tests/architecture/` or `biome.json` rules to get green. Anything you fixed that a template should have prevented is **template drift**: list it in the final report so it can be fixed in the plugin's templates.

11. **Commit.** `git add -A && git commit -m "chore: scaffold dashboard stack"`. If stage 1 created a GitHub repo, push only after the user confirms.

## Mode: audit

For an existing app. Change nothing without approval.

1. Compare installed versions to `bun info <pkg> version` for the packages in step 1.
2. Run the architecture rules from inside the app's `tests/` tree, so its Vitest config picks them up:

   ```bash
   mkdir -p tests/.audit && cp -R "${CLAUDE_PLUGIN_ROOT}"/templates/stack/tests/architecture/. tests/.audit/
   find tests/.audit -name '*.ts' -exec sed -i.bak "s/{{created}}/$(date +%F)/" {} + && find tests/.audit -name '*.bak' -delete
   [ -f docs/dependencies.md ] || { mkdir -p docs && cp "${CLAUDE_PLUGIN_ROOT}/references/dependencies.md" docs/ && touch .audit-added-deps; }
   bunx vitest run tests/.audit --reporter=verbose
   rm -rf tests/.audit; [ -f .audit-added-deps ] && rm -rf docs/dependencies.md .audit-added-deps
   ```

   If the app's Vitest config does not include `tests/**`, report that as a finding (tests must live in `tests/`) and run `bunx vitest run --dir tests/.audit` instead.
3. Report: version gaps, folder-map violations with the move each needs, colocated tests with their `tests/` destination, missing headers, unapproved dependencies, missing scripts, ESLint or Prettier still present.
4. Propose the fixes as one plan. Apply only what the user approves, then run the gate from step 10.

## Final report

- Versions installed.
- Gate result (`bun run check` output tail).
- Template drift, if any.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
