# Minors: every deferred minor from the Cloudflare and Tier 5 reviews

Approved by David 2026-12-17 ("yes we need to fix literally all minors please make sure its dialed in").

## Intent

Close every minor the last two reviews deferred, each with a test that fails first, before the UI/UX rules phase.

## Approaches

- **One branch, one fix per minor (picked).** Each fix is small and local to one file; a shared plan buys nothing.
- Fold the minors into the UI/UX phase. Rejected: David wants them closed first.

## Fixes

| # | Minor | Fix |
|---|---|---|
| M1 | D1 unique indexes treat `true` and `1` as equal | Unique indexes key on each field's value and its JSON type (`json_type` on D1). Postgres had the twin bug (`doc->>'f'` makes `1` and `"1"` equal): its unique indexes add `jsonb_typeof`. |
| M2 | Disk storage sidecar clash | File bodies under `STORAGE_DIR/data/`, content types under `STORAGE_DIR/meta/`. Nothing released, so no migration. |
| M3 | A key that is both file and folder gives a raw 500 | ENOTDIR, EISDIR and EEXIST on `put` become CONFLICT; `get` gives null, `remove` does nothing. |
| M4 | Symlinks in `STORAGE_DIR` are followed | Every path is checked with `realpath` to stay under the root; `list` skips symlinks; a symlinked key reads as missing and `put` on one is refused (CONFLICT). |
| M5 | `getAuth` outside a request on Cloudflare keeps a memory Kv | Cloudflare `getKv()` returns a Kv that looks up the store on every call: the request's KV binding when there is one, memory otherwise. Cached auth and the cached rate limiter reach Workers KV inside requests. No seam change. |
| M6 | Non-numeric Analytics Engine value becomes NaN | Rows whose value is not a finite number are dropped from the series. |
| M7 | Missing AI binding answers 500 | `workerAi` throws `AppError("UNAVAILABLE")` (503) when there is no `AI` binding or no Cloudflare context. |
| M8 | THREAT-MODEL N4 out of date | N4 says inbound `x-request-id`/`cf-ray` are reused only with `TRUST_REQUEST_ID=true`. |
| M9 | Mongo test database name relies on `isolate` | Each `openTestDb()` call gets its own random database, dropped in the calling file's `afterAll`. `testDbUrl()` takes the database name. |
| M10 | A metrics sink that always throws stays silent | defineRoute reports the first sink failure at warn, then at most once a minute. |
| M11 | `git@github.com` in log text is masked | Addresses whose local part is exactly `git` are kept. Every other address is still masked. |

## Calls made (Claude's)

- M1 also fixes Postgres; the contract test runs on all three databases, so the bug has to go everywhere at once. Mongo already keeps types apart.
- M10 throttles per process (per isolate on Workers); a dead sink reports once a minute per instance at most.
- M11 exempts only `git@`: it is the one common non-personal local part in remotes and stack traces.

## Verification

Plugin check; the four generated apps (postgres+coolify, mongo+coolify, postgres+cloudflare, d1+cloudflare): typecheck, lint, tests with coverage. One review at the end.

## Review (2026-12-17)

Built as planned, except M5: Cloudflare `getKv()` looks up the store on every call, so no seam was needed.

Fixed after review, each with a test that failed first: typed unique indexes get a new name and the old untyped index is dropped, so existing databases pick up M1; removing a file prunes the folders it leaves empty, so a former folder name can become a file; `git@` is kept only when no local-part character (any letter, `~`, `!`, ...) comes before it (`joségit@` is masked); `testDbName` refuses to run outside a test file. Also: `put` checks both trees before writing, so a clash never leaves a stale content type; storage JSDoc says a `get` body must be read or cancelled and names the check-then-open window (needs write access to STORAGE_DIR).

No deferred minors.
