# Skills roadmap: gaps from the cps dash and ANPR audit

Agreed with David 2026-12-17. Source: a grep audit of `cps-sh/dash` (2bc8e18) and `ANPR-chrome/dashboard` (ad02048) against the plugin. Each skill gets its own spec, plan, build, one review, merge, in this order. Stop at each boundary for /compact.

| # | Skill | Covers | Status |
|---|---|---|---|
| 1 | `dashboard-commands` | ⌘K palette (cmdk), pages + actions + record search, recents, one shortcut registry, `useShortcut`, `?` shortcut sheet, checks | built |
| 2 | `dashboard-data-views` | tables, URL filter state, cursor/offset paging, empty states, `tabular-nums`, virtual table body | built |
| 3 | `dashboard-feedback` | toasts, toast undo, one announcer region, hold-to-confirm, danger dialogs, `useTransition` pending UI | built |
| 4 | `dashboard-mobile` | drawers/sheets, swipe rows, bench harness (mobile, a11y, speed, baseline compare) | built |
| 5 | `dashboard-charts` | chart tokens, legends, accessible fallbacks | built |
| 6 | `dashboard-streaming` | SSE and stream readers; sanctioned exception to the effect-fetch check | built |
| 7 | governance additions | `no-dashes`, `metadata`, `reachability`, `cache-scope` from cps; `typedRoutes`; re-test Cloudflare `cacheComponents` (ANPR runs it on OpenNext) | built |
| 8 | `dashboard-inputs` | combobox, multi-select, date and range pickers, file input on React Aria; records date filter | built |
| 9 | `dashboard-uploads` | ticketed streaming uploads into the target's storage, limits, sniffing, private reads, profile picture | built |
| 10 | CSV (in `dashboard-data-views`) | export of the filtered view, previewed and re-checked import | built |
| 11 | `dashboard-notifications` | inbox, polled bell, per-kind email settings, notify() | built |
| 12 | Account lifecycle (in `dashboard-pages`) | email change, data export, account deletion with purge | built |
| 13 | `dashboard-workspaces` | workspaces, roles, invitations, switcher, scopedRepo + tenant-scope rule | built |
| 14 | `dashboard-webhooks` | signed outgoing webhooks, retries, delivery log | built |
| 15 | `dashboard-jobs` | background jobs: enqueue, leased cron run, retries | built |
| 16 | `dashboard-start` / `-improve` / `-port` | entry paths: create, improve in place, port with parity | built |
| 17 | `dashboard-legal` | SaaS legal pages, cookie consent, age floor, terms acceptance | built |

Each skill follows the existing shape: SKILL.md, template code in `templates/stack/src/`, a sample on the overview page, architecture checks where a static check can catch the mistake, all four apps green.
