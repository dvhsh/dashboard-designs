# Tier 5: testing, plus the deferred minors

Approved by David 2026-12-17 ("go ahead with tier 5, get all the minors done"). Harvest items 42-44, and every deferred minor from the auth, observability and security-deploy specs except the real Docker build, which waits for real-world testing.

## Intent

Tests that run the same way on every machine: dates checked in a timezone that is not UTC, no stray network calls, one database server per run instead of one per file, and a plain split between fast unit tests and tests that hit a database. The minors close the small holes the earlier reviews left open.

## Approaches

- **Suffix for database tests (picked, Claude's call).** A test that needs a database is named `*.db.test.ts` and runs in the `integration` project. The mirror rule already reads `.db` as an aspect, so no file moves and no rule changes.
- A `tests/integration/` folder, as in tny. Rejected: it breaks "tests mirror src" and the mirror rule.

## Shape

Testing:

| Change | Where |
|---|---|
| Projects `unit` (node), `components` (jsdom), `integration` (node, `*.db.test.ts`, 120 s hook timeout) | `stack/vitest.config.ts` |
| `TZ=America/Los_Angeles` for every project, so date bugs that hide in UTC show | `stack/vitest.config.ts` |
| `fetch` refuses in tests unless a test stubs it or injects a fetcher | `stack/tests/_helpers/setup.ts` |
| `globalSetup` for the integration project; a no-op in the stack, one shared MongoDB replica set in the mongo variant, handed to tests with `provide`/`inject` | `stack/tests/_helpers/global-setup.ts`, `data/mongo/tests/_helpers/global-setup.ts`, `data/mongo/tests/_helpers/test-db.ts` |
| Database tests renamed to `*.db.test.ts` | `data/*/tests/**` |
| The injection seam (deps argument with app defaults: clock, fetch, Kv, report, metrics) written down as the house pattern | `skills/dashboard-stack/SKILL.md` testing section |

Minors:

| # | Fix |
|---|---|
| A1 | `/api/auth/api-key/*` over HTTP answers 404: keys are created and revoked only through the audited `keys.ts`. |
| A2 | `action()` refuses API keys (401): keys are for routes. |
| A3 | `migrateAuth` reports the first failure at `warn` before its one retry. |
| O1 | Inbound `x-request-id`/`cf-ray` are reused only when `TRUST_REQUEST_ID=true`; otherwise every request gets a fresh UUID. |
| O2 | `scrubSecrets` masks email addresses and `name=value` secrets after a space, comma, semicolon or parenthesis. |
| O3 | `/api/ready` logs a probe only when its state changes, and the 503 body is `{ ready: false }` without names. |
| O4 | A metrics sink that throws is swallowed; the response still goes out. |
| S1 | A test compares the proxy redirect's full header set with `securityHeaders(false)`. |
| S2 | The matcher stays (public images must load signed out); THREAT-MODEL I1 says the proxy is a convenience and pages and routes check for themselves. |
| S3 | THREAT-MODEL I3 says what `action()` does: an actor always, a permission unless the action is open to any signed-in user, never an API key. |
| S4 | Confirmed: the prerendered `/sw.js` keeps `cache-control: no-cache, no-store, must-revalidate` (`.next/server/app/sw.js.meta`). No change. |
| S5 | `compose.yaml` and the stack skill say the Postgres major tag is pinned and a major bump needs a dump and restore. |

## Calls made (Claude's)

- No `server-only` alias: the base does not import `server-only` (no new dependency); the `@whererun` tags and boundary rules do that job. Cost if wrong: add the package and the alias later.
- PGlite stays one instance per test file: it boots in milliseconds and runs the real `ensureSchema`, so a global server buys nothing.
- `TRUST_REQUEST_ID` defaults to false. Behind Cloudflare an app turns it on to keep `cf-ray`.

## Not done

The Docker image and compose files are still unbuilt; David tests them for real later.

## Review (2026-12-17)

Fixed, each with a test that failed first: the API key write block matches the decoded, lower-cased path (`cr%65ate`, `API-KEY` no longer slip past); the email pattern has bounded parts so a long hostile string stays linear; inline secrets are caught at line start and after `[`, `{` or a quote.

Deferred minors:
- Each Mongo test file's database name is unique per module instance; `isolate: false` would make files share one. Keep isolation on.
- A metrics sink that always throws stays silent.
- Emails like `git@github.com` in log text are masked too.
