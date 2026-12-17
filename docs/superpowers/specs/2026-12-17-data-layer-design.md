# Data layer (harvest Tier 2b-1)

Tier 2b is split: 2b-1 is the data layer (#28 client, #29 transaction retry, #30 audit log); 2b-2 is auth (better-auth, `can()`, sessions, API keys, `action()`, `defineRoute`), which sits on it.

## Shape

- `templates/data/common` (every app) and `templates/data/<mongo|postgres>` (one, chosen in stack step 1).
- `src/lib/db/types.ts`: `Db { repo, transaction, ping, close }`, `Repo<T> { findById, findOne, findMany, insert, update, remove }`, `defineCollection(name, indexes)`. Documents are JSON with a string `id` (UUIDv7 from `src/utils/id.ts`, monotonic per process); dates are ISO strings. Filters are equality on top-level fields. `findMany` pages by id (`after` cursor, `asc`/`desc`, 1..200).
- Duplicate unique keys throw `AppError("CONFLICT")` on both adapters.
- `transaction(work)` hands `work` a `tx` Db; repos from it join the transaction; nesting reuses it. Mongo relies on the driver's `withTransaction` retries; Postgres retries SQLSTATE 40001/40P01 with jitter (`retry.ts`), then gives up as CONFLICT.
- `getDb()` in `src/lib/db/index.ts`: one connection per process on `globalThis`, failed connects retried, index builds report through `onError` and never stop start-up.
- Audit log: `recordAudit(db, entry)` / `listAudit(db, filter, after)`; `actorKind` user, apiKey or system; written with the transaction handle so it commits with the change.
- Architecture rule `db-driver-isolation`: only `src/lib/db/adapter.ts` imports `mongodb`, `pg`, PGlite or a query builder.
- `DATABASE_URL` is a required env key.

## Calls made

- **Postgres is a jsonb document store, not Drizzle.** One `(id text primary key, doc jsonb)` table per collection, a GIN `jsonb_path_ops` index for `@>` filters, expression indexes for declared indexes. Both adapters then behave identically and swapping databases is one file, which is what "generic and abstract" asked for. `drizzle-orm` is dropped from the approved list. Cost if wrong: relational queries (joins, aggregates) need raw SQL in the adapter, or Drizzle comes back as an opt-in later.
- Tests run on PGlite and `mongodb-memory-server` (replica set, for transactions) through one shared contract, so both adapters are held to the same behaviour.
- Verified on two generated apps (Postgres and MongoDB): lint, typecheck, 112 / 109 tests, coverage floor, build.
