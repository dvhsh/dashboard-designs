# Notes

When the plugin falls short in a real app, record it, so the plugin can be fixed instead of the same workaround being made in every app.

Record a note when:

- you had to deviate from a skill, or fix something a template should have got right (`workaround`), or
- the person corrected a result that followed the plugin (`correction`).

Skip one-off choices that belong to this app only, and mistakes that did not come from the plugin. Record it when the work is done, not in the middle.

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/notes.ts" add --app . --file <plugin file at fault> \
  --source <workaround|correction> --problem "<what went wrong>" --fix "<what the plugin should do instead>"
```

`--file` is relative to the plugin, such as `templates/stack/src/components/shared/data-table.tsx`. If the output says notes are off, carry on: the person has not turned them on. Do not turn them on for them.

## Keep the app out of it

A note can lead to a change in a public repo (`dashboard-learn`). Write what went wrong with the plugin, never what the app is:

- No app, company, client or person names, no URLs, no code or data from the app.
- Use the plugin's sample names: `records`, `overview`, `/admin/metrics`.
- Do not hint at the business. "A table with 14 columns overflows at 393 px" is fine. "The loan approvals table overflows" is not.

The script refuses names it can recognise, home paths, URLs and emails. It cannot recognise a description, so that part is on you. If it refuses a note, reword it; never misspell a name to get past it.

## Where notes live

In `~/.dashboard-designs/` on this machine, and nowhere else. Nothing is sent. `bun "${CLAUDE_PLUGIN_ROOT}/scripts/notes.ts" on` turns notes on, and deleting the folder turns them off and forgets them.
