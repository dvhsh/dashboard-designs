# Server edge (harvest Tier 2a)

Approved 2026-12-17: Tier 2 split into 2a (request edge, no database) and 2b (database, better-auth, sessions, API keys, permissions, audit log, `action()`, `defineRoute`).

## What 2a ships (templates/stack)

| File | Harvest | Notes |
|---|---|---|
| `src/lib/env.ts` | #16 | `REDIS_URL` required on a production server, not during `next build`. `SKIP_ENV_VALIDATION` honoured only during build or outside production. Blank values count as missing. `CRON_SECRET` optional, 32+ chars. |
| `src/lib/errors.ts` | #17 | Codes with status and copy. `toErrorBody` is the envelope for API, actions and MCP; non-AppErrors become INTERNAL with generic copy. `errorLabel` never logs messages. |
| `src/utils/safe-next.ts` | #26 | Pure, so it lives in utils. |
| `src/lib/kv.ts` | #27 | `Kv` with `incrBy(key, by, ttl)` (INCRBY + EXPIRE NX in one MULTI). Redis via the approved `redis` package, connects lazily; memory store with injected clock and a size cap. `getKv()` is a `globalThis` singleton. |
| `src/lib/http/respond.ts` | | `jsonError`, `errorResponse`, `withHeaders`, `noStore`. |
| `src/lib/http/body.ts` | #20 | 415 / 413 (header and real size) / 400 with first message per field. |
| `src/lib/http/cross-site.ts` | #21 | `Origin` against the request origin and `APP_URL`; `Sec-Fetch-Site` same-site or cross-site refused. |
| `src/lib/http/rate-limit.ts` | #22 | Fixed window, key `rl:<scope>:<subject>:<windowStart>`, fails open through `onError`, 429 with `RateLimit-*`, `Retry-After`, no-store. |
| `src/lib/http/bearer.ts` | #23 | sha256 + `timingSafeEqual`, 503 unconfigured, failures throttled per client IP. |
| `src/lib/http/client-ip.ts` | | Trusts the reverse proxy's `X-Forwarded-For`. |

## Calls made

- Redis client is `redis` (node-redis), already approved, not Bun's built-in `RedisClient`: `next dev` and `next start` run on Node unless started with `bun --bun`, so `import "bun"` would break.
- No logger yet (Tier 3): failure hooks are callbacks (`onError`) so the logger wires in later without changing callers.
- Review fixes: `safeNext` rechecks the normalised path (`/.//evil.com`); bodies are read as a stream and cancelled past the cap; `clientIp` uses X-Real-IP, else the last X-Forwarded-For entry; a failed Redis connect is retried; the Redis client gets an `error` listener (`getKv(url, onError)`) so an outage cannot crash Node. `EXPIRE NX` needs Redis 7+.
- Verified in a generated app: lint, typecheck, 79 tests, coverage floor, build, and `redisKv` against a live Redis.
