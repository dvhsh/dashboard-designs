# Outgoing webhooks: design

Date: 2026-12-17 · Branch: `feat/dashboard-webhooks` · Tier: data · Goal: `docs/superpowers/goal.md` phase 7

## Intent

Other systems want to hear when something happens in a workspace: a project created, an invoice paid. A webhook POSTs a signed JSON event to a URL the workspace chose. Receivers must be able to prove that the event came from us and was not replayed. A receiver that is down must still get the event later, and the workspace must be able to see what was sent and what failed.

## Goals

- **Endpoints per workspace.** Owners and admins manage them on `/settings/webhooks`:
  - add an endpoint (URL and events), with its signing secret shown once
  - enable, disable, rotate the secret, delete
  - send a test event
- **Signed deliveries** following the Standard Webhooks spec:
  - Headers: `webhook-id`, `webhook-timestamp` and `webhook-signature: v1,<base64 HMAC-SHA256(secret, "<id>.<timestamp>.<body>")>`.
  - A secret is `whsec_` plus 32 random bytes in base64.
- **Retries with backoff.** A delivery is tried at once. It is tried again after 1 minute, 5 minutes, 30 minutes, 2 hours, 6 hours and 24 hours, then marked failed. A 2xx answer within 10 seconds counts as delivered, and redirects are not followed.
- **A delivery log.** The newest 50 per endpoint, each with its status, attempts, last HTTP status or error, and a **Resend** action.
- **A cron route,** `POST /api/cron/webhooks` (bearer `CRON_SECRET`), sends deliveries that are due, at most 50 a run. The skill shows the Coolify cron and the Cloudflare `scheduled` trigger.
- **`emit(orgId, event, data)`** is the one call features use. The first event is `project.created`.

## Non-goals

- Incoming webhooks. A payload transform or a per-endpoint filter beyond the event list. A visual retry queue.
- DNS-based SSRF defence. Workers cannot resolve DNS before `fetch`. See the anti-goals.

## Anti-goals

- **SSRF.** A URL must be `https:`, with `http://localhost` allowed only outside production. Its host must not be:
  - an IP literal in a private, loopback, link-local or metadata range
  - `localhost`, or anything ending in `.local`, `.internal` or `.localhost`

  DNS rebinding remains possible, and the skill says so. The cleanest fix where it matters is an egress proxy.
- **A secret that leaks.** It is shown once at creation or rotation, never listed again, and never logged.
- **A retry storm.** Backoff is fixed, and a run sends at most 50.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Deliveries table, a first attempt in the background, retries by a cron route | Works on Node and Workers, needs no queue service, and the log is the table. Retries are as punctual as the cron (every minute). |
| B | Cloudflare Queues or a Node worker | Better throughput. Phase 8 (background jobs) can move the sends onto its queue. |
| C | Svix (hosted) | Paid. |

## Design

- **Collections** (both are workspace collections):
  - `webhook_endpoints { id, orgId, url, secret, events: string[], enabled, createdAt }`
  - `webhook_deliveries { id, orgId, endpointId, event, body, status: "pending" | "ok" | "failed", attempts, nextAttemptAt, lastStatus, lastError, createdAt, deliveredAt }`
- **`src/lib/webhooks/`:**
  - `url.ts`: `checkWebhookUrl(url, { production })` answers ok or a message key.
  - `sign.ts`: `newSecret()` and `signature(secret, id, ts, body)`.
  - `deliver.ts`: `attempt(delivery, endpoint, { fetcher, now })` updates the row, using the backoff `RETRY_AFTER_MS`.
  - `emit.ts`: `emit(orgId, event, data, { db, background? })`.
  - `run.ts`: `runDue({ db, fetcher, now, limit })` sends the due deliveries across workspaces. The cron is a system actor, so this file reads through a narrow `dueDeliveries` exported from `scoped.ts`.
  - `endpoints.ts`: manage endpoints, gated by `requireMember` as owner or admin.
- **The `scoped.ts` exception:** `dueDeliveries(db, now, limit)` is the only cross-workspace read, and it lives next to `scopedRepo`.
- **Body:** `{ "type": event, "timestamp": iso, "data": data }`.
- **UI:** `/settings/webhooks`, linked from `/settings/workspace`.

## Tests

- `url.test.ts`:
  - `https` passes, `http` fails, except localhost outside production.
  - Each private range and blocked name fails: `10.x`, `172.16.x`, `192.168.x`, `127.x`, `169.254.169.254`, `[::1]`, `fd00::`, `localhost`, `x.internal` and `x.local`.
- `sign.test.ts`: the signature matches the Standard Webhooks test vector, and the secret format holds.
- `deliver.db.test.ts`:
  - 2xx gives ok.
  - 500 gives pending with `nextAttemptAt` = now + 1 minute.
  - Attempt 7 failing gives failed.
  - A timeout and a redirect count as failures.
  - The request carries the three headers.
- `emit.db.test.ts`: only enabled endpoints subscribed to the event get a delivery, and only in their workspace.
- `run.db.test.ts`: only due deliveries are sent, and at most `limit`.
- `endpoints.db.test.ts`:
  - A member cannot add an endpoint.
  - The secret shows once, and list answers without secrets.
  - Another workspace's endpoint cannot be touched.
- No markup tests.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- Critical: the run read only the first 200 pending deliveries, so rows waiting for a later retry could hide due ones for up to a day, across every workspace. `dueDeliveries` now pages through all pending rows (up to 10,000) before picking the due ones (`run.db.test.ts`).
- Overlapping runs sent the same delivery twice. Each delivery is now claimed with a lease before sending, and a run sends only what it still holds. Delivery stays at least once, and the skill tells receivers to dedupe on `webhook-id` (`run.db.test.ts`).
- A failing `emit` failed `createProject` after the project existed. It is now reported and never thrown (`projects.db.test.ts`).
- SSRF gaps are closed (`url.test.ts`):
  - trailing-dot names
  - IPv4-compatible, IPv4-translated, NAT64 and 6to4 IPv6 forms that embed private addresses
  - IPv6 and IPv4 documentation ranges

  Each send also checks the stored URL against today's rules, so an old `http://localhost` endpoint is not called in production (`run.db.test.ts`).
- The delivery log read 200 rows unordered. It now pages through the endpoint's deliveries before taking the newest 50.
- Wrong cron secrets are throttled (10 a minute per client).
- Minor, fixed:
  - A waiting delivery cannot be resent, which would restart its retries endlessly, and resending clears the last error (`endpoints.db.test.ts`).
  - Events over 256 KB are refused (`emit.db.test.ts`).
  - The settings page shows "owners and admins only" only for that case. Other errors surface.

Rulings on the rest:

- The settings page reads deliveries endpoint by endpoint. Workspaces have a handful of endpoints.
- The settings actions' internal `never` casts stay. The endpoint functions are typed, and the casts sit inside one helper.
- `production` comes from `NODE_ENV`. A wrong build mode is a deploy mistake the env review catches.
- A secret stays on screen until the next reload, by design: it is the only time it is shown.
- `lastError` shows the error's name (`TimeoutError`, `endpoint off`) as technical detail, like an HTTP status.
- Double clicks on settings buttons repeat idempotent actions, or ones the server refuses (a waiting resend).

No deferred minors.

