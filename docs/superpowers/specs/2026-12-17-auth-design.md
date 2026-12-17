# Auth (harvest Tier 2b-2)

Sits on the 2b-1 data layer. Covers harvest #18 (`action()`), #19 (`defineRoute`), #24 (API keys), #25 (session helpers) and the permission model David chose on 2026-12-17: better-auth access control, generic to a full app or ecosystem, not only MCP.

## Shape

- Packages: `better-auth` and `@better-auth/api-key` (1.7.x, first-party, approved). Adapters come from `better-auth/adapters/*`; no other new deps.
- `src/lib/db/adapter.ts` (per variant) gains `authDatabase(url)` and `migrateAuth(url)`. The driver stays in that one file:
  - MongoDB: `mongodbAdapter(client.db(), { client })`; `migrateAuth` is a no-op (collections need no schema).
  - Postgres: a `pg` Pool that better-auth's Kysely adapter detects; `migrateAuth` runs better-auth's `getMigrations` under an advisory lock. better-auth's tables are ordinary relational tables, separate from the jsonb collections.
- `src/lib/auth/permissions.ts`: one `statement` (resource to actions) built on the admin plugin's defaults plus `apiKey` and `audit`; `ac = createAccessControl(statement)`; roles `user` and `admin`. A permission is written `"audit:read"`. `can(actor, permission)` is the only check: system always passes; a user passes when their role allows it; an API key passes when the key's own permissions list it.
- `src/lib/auth/actor.ts`: `Actor = user | apiKey | system`, matching the audit log's `actorKind`.
- `src/lib/auth/auth.ts`: `createAuth({ database, secret, baseURL, kv })` (email and password, admin plugin with `ac` and roles, api-key plugin, `nextCookies`, Redis as `secondaryStorage` through `Kv`) and `getAuth()`, one per process. Route `src/app/api/auth/[...all]/route.ts`.
- `src/lib/auth/session.ts`: `actorFrom(headers, auth)` reads a session cookie, else an `x-api-key` header. `requireUser()` throws `AppError("UNAUTHORIZED")`; `requirePageUser(next)` redirects to `/sign-in?next=` through `safeNext`.
- `src/lib/auth/keys.ts`: `createServiceKey(actor, { name, permissions })` refuses permissions the creator lacks, so a key never exceeds its owner.
- `src/lib/action.ts`: `action({ input, permission }, handler)` returns `(raw) => Promise<ActionResult<T>>`, `{ ok: true, data } | { ok: false, error: { code, message, fields? } }`. Never throws.
- `src/lib/http/define-route.ts`: `defineRoute({ auth, permission, limit, body }, handler)`. Order: cross-site check (cookie auth only), actor, permission, rate limit (per actor, else per IP), capped zod body, handler; errors through `errorResponse`; every response `no-store`.
- Env: `BETTER_AUTH_SECRET` (min 32), required; placeholder at build.

## Calls made

- Auth code is DB-agnostic and tested against better-auth's memory adapter; each variant's adapter test runs `authDatabase` + `migrateAuth` against PGlite or the in-memory replica set.
- Keys use the header `x-api-key` and prefix `dk_`. Cost if wrong: a rename in two constants.
- Review fixes (one pass, tests first): the api-key plugin's own per-key limit (10 uses a day by default) is off, `defineRoute` limits instead; a key's owner is loaded on every request, so a banned or deleted owner's keys stop, and `can()` requires both the key's permission and the owner's current role.
- Sign-up stays open (new users get `user`). Invite-only is one line, `disableSignUp: true`, noted in `auth.ts`. Cost if wrong: a public deploy accepts strangers who can make keys with `user` rights only.
- Deferred minors: better-auth's own `/api-key/create|update|delete` HTTP endpoints bypass the audit log (they cannot grant permissions); API keys may call server actions; `migrateAuth` retries any error once and drops the first.
- No browser auth client or sign-in page yet; those land with the UI tier.
- Email verification and password reset need a mailer, which the base does not ship; both stay off.
