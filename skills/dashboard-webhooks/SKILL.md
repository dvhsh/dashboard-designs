---
name: dashboard-webhooks
description: Use when a dashboard-designs app must tell other systems about events - outgoing webhooks, signed callbacks, delivery retries, a delivery log - or when reviewing webhook code for SSRF, signature, replay or retry problems. Builds on dashboard-workspaces (endpoints belong to a workspace). Triggers on "webhook", "callback URL", "notify another system", "event subscription", "signature header", "HMAC", "retry with backoff", "delivery log", "Standard Webhooks", "Svix".
---

# Dashboard webhooks

A workspace's owners and admins add endpoints on `/settings/webhooks`. Features call `emit(orgId, event, data)`, which queues a delivery for every enabled endpoint subscribed to the event. A cron run sends what is due, signs each delivery the Standard Webhooks way, and retries with backoff.

## Emit an event

```ts
await emit(orgId, "invoice.paid", { id, amount }, { db });
```

Add the event name to `WEBHOOK_EVENTS` (`src/lib/webhooks/events.ts`). `createProject` emits `project.created` as the worked example.

## Sending

- `POST /api/cron/webhooks` runs a batch of up to 50 due deliveries (one indexed query, oldest first), and stops starting new ones after 25 s so runs never pile up. Call it every minute with `Authorization: Bearer $CRON_SECRET`:
  - Coolify: a scheduled task running `curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" $APP_URL/api/cron/webhooks`.
  - Cloudflare: a cron trigger (`"triggers": { "crons": ["* * * * *"] }`) whose `scheduled` handler fetches the route.
- A run claims each delivery with a lease before sending, so overlapping runs send it once. Delivery is still **at least once**: receivers dedupe on `webhook-id`. Each send checks the stored URL against today's rules first.
- Each attempt is a POST of `{ type, timestamp, data }` with these headers:
  - `webhook-id`
  - `webhook-timestamp`
  - `webhook-signature: v1,<base64 HMAC-SHA256(secret, id.timestamp.body)>`
- 2xx within 10 s delivers. Redirects are not followed.
- Failures retry after 1 min, 5 min, 30 min, 2 h, 6 h and 24 h, then the delivery fails. **Resend** in the log queues it again.
- Receivers verify with any Standard Webhooks library, using the `whsec_` secret. They should reject timestamps older than 5 minutes, which stops replays.

## Safety

- **SSRF.** `checkWebhookUrl` allows only public `https` URLs, with `http://localhost` allowed outside production. It refuses:
  - private, loopback, link-local, metadata, CGNAT and multicast addresses, however they are written (decimal, hex, IPv4-mapped IPv6)
  - `localhost`, `.local`, `.internal`
  - URLs with credentials

  On Node, the host is resolved before every send (`resolveHost`), and any private address refuses the delivery (`checkResolved`), so a name like `127.0.0.1.nip.io` cannot reach the host network. Workers cannot resolve first, and the edge cannot reach a private network anyway. A rebind between the check and the connection is still possible: put an egress proxy in front where that matters.
- Test sends: 5 a minute per endpoint (`TEST_SENDS_PER_MINUTE`), `RATE_LIMITED` past that.
- **Secrets.** A secret is shown once, at creation or rotation. Lists never carry it, and it is never logged.
- **Tenancy.** Endpoints and deliveries are workspace collections behind `scopedRepo`. The cron's cross-workspace read is `dueDeliveries`, the one exception, and it lives in `scoped.ts`.
- **Deleting an endpoint** deletes its deliveries, so nothing more is sent.
- **Size.** Events over 256 KB are refused (`MAX_EVENT_BYTES`), because each endpoint stores its own copy.
- **Cron auth.** Wrong secrets are throttled (10 a minute per client).

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
