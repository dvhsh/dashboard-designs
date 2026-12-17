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
- Review fixes (one pass, contract tests first):
  - `where`, ids and fields go through `cleanWhere` / `cleanFields` / `assertId` in both adapters: plain top-level keys, scalar filter values, no `_id`, `$` or dots. Mongo compares with `$eq`. Closes operator injection from request bodies.
  - `null` in `where` means null or missing on both; `undefined` is dropped from filters and patches; an empty patch is a read.
  - Unique indexes ignore missing and null fields on both (Mongo `partialFilterExpression` with `$type`).
  - Postgres: ids `collate "C"` (byte order, as Mongo); index names carry a hash (no cross-collection clash, under 63 bytes); schema set-up runs in one transaction under an advisory lock with a savepoint per index; writes inside a transaction get a savepoint, so a caught CONFLICT does not poison it; a failed rollback discards the pooled connection and keeps the original error; the pool is closed if set-up fails.
  - MongoDB: transactions use the same bounded `withRetry` instead of the driver's 120-second `withTransaction` loop, because a write error aborts a MongoDB transaction; the client is closed if connect fails.
  - Contract: a CONFLICT inside a transaction rolls the whole transaction back. Only Postgres lets a caller catch it and continue.
- Index builds stay awaited at start-up, so unique constraints hold from the first request. Cost: a first boot against a large existing collection waits for the build.
- Verified on two generated apps (Postgres and MongoDB): lint, typecheck, 125 / 119 tests, coverage floor, build.
