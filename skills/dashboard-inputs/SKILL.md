---
name: dashboard-inputs
description: Use when a dashboard-designs form needs more than a text box - choosing one item from a long or searchable list, choosing several, picking a date or a date range, or attaching files - or when reviewing such an input for keyboard, screen-reader, locale or time-zone bugs. Stage 3 of the dashboard-designs flow. Triggers on "combobox", "autocomplete", "typeahead", "select search", "multi-select", "tags input", "chips", "date picker", "calendar", "date range", "from to dates", "file input", "file upload", "drag and drop files", "dropzone", "react-aria".
---

# Dashboard inputs

The stack ships Combobox, MultiSelect, DatePicker, DateRangePicker and FileInput in `src/components/shared/inputs/`, built on `react-aria-components`. React Aria handles keyboard use, focus and screen-reader announcements, including date ranges, which hand-built pickers usually get wrong. Every input posts through a plain `<form>` to a server action. Each one has a label, a hint and an error that follow the same rules as `Field`.

## Which input

| Need | Use |
|---|---|
| A few fixed choices (up to about 7) | native `Select` from `ui/` (the phone's own picker is better) |
| One choice from a long list, or from the server | `Combobox` (`items`, or `load(query, signal)`: pass a stable function, from `useCallback` or module scope, or each render restarts the search) |
| Several choices | `MultiSelect` (`max` caps the count) |
| One day | `DatePicker` (`min`, `max`) |
| A span of days | `DateRangePicker` (`presets` adds Today, Last 7 days, Last 30 days and This month) |
| Files | `FileInput` (`accept`, `multiple`, `maxBytes`) |

## What the server receives

| Input | `FormData` |
|---|---|
| Combobox | `name` = the chosen id, or `""` |
| MultiSelect | `name` once per id: `form.getAll(name)` |
| DatePicker | `name` = `YYYY-MM-DD`, or `""` when incomplete or impossible |
| DateRangePicker | `${name}From`, `${name}To` |
| FileInput | `name` = each `File`. A picker left empty still sends one nameless, empty file: skip `f.name === ""` |

A UTC filter passes `timeZone="UTC"` to `DateRangePicker`, so its presets count today in the same zone. A form that checks dates against today sends the browser's date too: the server accepts it within a day of its own (`checkReport`'s `today`). A reversed range stays on screen with its message and is never handed to `onChange`. A link may carry one end of a range only; `/records` names it and offers **Clear dates**.

Read dates with `parseIsoDate` from `src/lib/dates/calendar-date.ts`. It returns `null` for anything that is not a real day. Dates never pass through a JS `Date`, so no time zone can move them by a day. A filter's end date is inclusive: match `createdAt < dayAfterIso(to)` in UTC, as `/records` does.

## Shared props

`label`, `hint`, `error` and `attempt` behave as they do on `Field`:
- The hint shows until an error replaces it.
- A server error hides once the person edits the field.
- A new `attempt` (the form state) brings the server's verdict back.

Each input also takes `aria-describedby`, which is joined with ours. Inputs are uncontrolled by default (`defaultValue`), and controlled with `value`/`onChange` in ISO strings.

**Refill after an error.** React 19 resets a form after its action runs. Send the submitted values back in the state, pass them as `defaultValue`, and key the form on the state. `src/app/[locale]/(dashboard)/overview/report-form.tsx` is the worked example.

## Files

`FileInput` refuses files outside `accept` or over `maxBytes`, keeps the rest, and announces each refusal. It lists each file once. Before hydration it is a plain visible file input, so it still works without JS.

Next's server actions accept 1 MB by default (`serverActions.bodySizeLimit`). Keep `maxBytes` under that limit, or raise both together. For anything bigger, or to show progress, use `UploadField` from `dashboard-uploads`: it uploads on pick and the form carries only ids.

## Rules and rulings

- `aria-imports`: only `src/components/shared/inputs/` may import `react-aria-components`, so styling and the field shell stay in one place.
- Matching is accent-blind (`foldContains`, the same folding as ⌘K).
- Popovers grow from the trigger's edge (`.popover-pop` in `theme.css`) on `surface-3`.
- React Aria's own strings (calendar navigation, segment names) come from its built-in translations through `I18nProvider`. `ariaLocale` maps `en-XA` to `en`. That is a ruling, the same as Turnstile's widget text.
- `bench:a11y` opens every `[data-a11y-open]` trigger and runs axe on the open popover. Give a new popover trigger that attribute.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
