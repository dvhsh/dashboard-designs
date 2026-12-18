---
name: dashboard-start
description: Use first, whenever someone asks for a dashboard, admin panel, back office or internal tool with dashboard-designs - building one, cleaning one up, or moving one over - before any other dashboard-* skill. Decides between three paths, create, improve or port, by looking at the folder, then hands over. Triggers on "build a dashboard", "make an admin panel", "clean up my dashboard", "improve this dashboard", "bring this app up to standard", "migrate my dashboard", "port to Next", "rewrite on the dashboard stack".
---

# Start here: create, improve or port

Run the audit on the folder first, then follow the path it names:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/audit.ts" <app folder>
```

| Path | When | Next |
|---|---|---|
| **create** | No `package.json` yet | `dashboard-governance`, then `dashboard-stack`, then the feature skills in stage order |
| **improve** | Next.js with `src/app` and Tailwind CSS: the house stack, more or less | `dashboard-improve`: adopt the plugin piece by piece, ranked by the audit, never a rewrite |
| **port** | Another framework, router, UI kit, a pages router, or no Tailwind | `dashboard-port`: build a new app from the plugin and move features over against a parity checklist |

The audit prints why it chose a path (for example `router: react-router-dom`, `ui: @mui/material`, `pages router, not src/app`). When a person wants a different path than the audit suggests, theirs wins. Say what it costs: improving an app on another stack means fighting every rule, and porting an app that is nearly there throws away work.

A private or internal dashboard stops at the feature skills. A dashboard offered to the public also takes the legal and compliance layer (consent, terms, privacy, age gate), when the plugin has it.
