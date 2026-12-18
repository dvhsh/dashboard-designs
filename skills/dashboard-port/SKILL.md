---
name: dashboard-port
description: Use when an existing dashboard runs on another stack (another framework or router, a UI kit like MUI or Chakra, the Next pages router, no Tailwind) and should become a dashboard-designs app (dashboard-start chose "port") - inventorying what it does, mapping each feature to the plugin, scaffolding the new app, moving features over in order, and proving parity before the switch. Triggers on "port my dashboard", "migrate to Next.js", "rewrite on the new stack", "move off MUI", "move off Create React App", "Vite to Next", "replatform".
---

# Port a dashboard to the plugin

A port builds a new app next to the old one and moves features across until nothing is left behind. The old app stays live until the parity checklist is complete.

## 1. Inventory the old app

Write `docs/port/inventory.md`. Read the code, not the marketing.

| Section | List |
|---|---|
| Pages | Every route: its purpose, who can see it, the data it reads, the actions on it |
| Data | Every model or table: fields, owner (person, workspace, global), volume |
| Roles | Who can do what |
| Flows | Sign-in, invites, payments, exports, imports, notifications, emails, background work |
| Integrations | Each outside service and how it is called (webhooks in and out, APIs, keys) |
| Quirks | Behaviour people rely on that no screen shows (defaults, sort orders, URLs bookmarked outside) |

## 2. Map it to the plugin

For each inventory row, name the skill and piece that replaces it:

- tables become `dashboard-data-views`
- forms become `dashboard-inputs` and `Field`
- files become `dashboard-uploads`
- teams become `dashboard-workspaces`
- outgoing events become `dashboard-webhooks`
- slow work becomes `dashboard-jobs`

A row with no equivalent is new app code. Say so, and keep it small.

## 3. Scaffold

Start a new folder with `dashboard-start`, then **create**: governance, stack, then the skills the mapping needs, in stage order. Pick the data tier and target the inventory points to: the database it already has where possible, so the data can move.

## 4. Move features in order

1. Auth and accounts.
2. The data model, with a migration script from the old store, run against a copy first.
3. The most used page.
4. The rest, by use.

Each feature lands with its tests, and its row on the checklist is ticked only when it matches the old app.

## 5. Parity, then the switch

Keep `docs/port/parity.md`: every inventory row, with these columns:

- `ported`
- `tested`
- `checked against the old app`
- notes (differences on purpose, and why)

Run both apps side by side (a staging domain for the new one) until every row is ticked or deliberately dropped with a reason. Then switch:

1. Freeze writes on the old app.
2. Run the final data migration.
3. Point the domain at the new app.
4. Keep the old one read-only for a set period (for example 30 days) before turning it off.

## Rules

- Never port and redesign in one step. Port first, with the same behaviour, then improve.
- Old URLs that people bookmarked or that other systems call get redirects, which are part of the checklist.
- Personal data moves only to places the new app's privacy notes describe.
