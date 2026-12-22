---
name: dashboard-improve
description: Use when an existing dashboard already runs on Next.js App Router with Tailwind CSS (dashboard-start chose "improve") and should be brought up to the dashboard-designs standard without a rewrite - auditing it, ranking what to fix, and adopting the plugin's skills one at a time. Triggers on "clean up this dashboard", "bring this up to standard", "audit my dashboard", "fix the accessibility in my app", "adopt dashboard-designs", "incrementally".
---

# Improve an existing dashboard

The app keeps working the whole time. Each step is one skill, adopted, tested and shipped, and then the next.

## 1. Audit

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/audit.ts" <app>
```

It ranks findings by tier, then by count:

| Tier | What | Why first |
|---|---|---|
| 1 | Accessibility, feedback, tenant and cache scope | People are locked out, or data reaches the wrong person |
| 2 | Swallowed errors, server-action exports, effect fetches, URL state | Bugs and lost work |
| 3 | Boundaries, arrow functions, console, copy outside messages, raw `<img>` and tables | Code health. Needed before the later skills fit. |
| 4 | Design and motion tokens | Looks |

## 2. Plan

Write `docs/improve/plan.md`: one row per skill from the audit, in tier order, with its count and the folders it touches. Add any skill the person asked for (charts, workspaces, webhooks) where it fits.

## 3. Adopt, one skill at a time

For each row:

1. Read the skill.
2. Copy only its pieces (files, constants, rules) from `templates/` into the app. Keep the app's own names where the skill allows.
3. Add the skill's architecture rules to the app's `tests/architecture/` (create it from `templates/stack/tests/architecture/` if it is missing), with an allowlist entry per file that still breaks them. Each entry needs its reason, and the list only ever shrinks. This is the one exception to the skills' "never add an allowlist entry": it covers files that broke the rule before the skill was adopted, never new code.
4. Fix the files and remove their allowlist entries.
   - Tier 1 and 2 fixes go in now.
   - Tier 3 and 4 on a working screen are fixed when that file is next touched for another reason. Until then the allowlist carries them.
   - Every fix is mechanical and keeps the behaviour: same output, same data, same flow.
5. Run the app's own checks, then ship.

Never stack two skills in one change, and never rewrite a working screen only to match a template.

## 4. Done

The audit comes back empty for the tiers the person cares about, and the allowlists are empty. Run the audit again after each skill, so the plan stays honest.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
