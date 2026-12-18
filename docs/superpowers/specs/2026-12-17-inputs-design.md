# Form inputs: design

Date: 2026-12-17 · Branch: `feat/dashboard-inputs` · Tier: stack (`templates/stack`) · Skill: `dashboard-inputs`

## Intent

A complete dashboard needs more than text boxes. Today the stack ships `Input`, a native `Select`, `Checkbox` and `Field`. It has no combobox, no date picker, no multi-select and no file input. Each app ends up building them by hand, and hand-built versions are where keyboard and screen-reader support breaks. This phase ships all four, styled with our tokens and accessible by default. Each one submits through a plain `<form>` to a server action, like every form already in the templates.

## Goals

- A **Combobox** (single choice, type to filter). It takes a static list or an async loader.
- A **MultiSelect**: several choices from a list, with removable chips.
- A **DatePicker** and a **DateRangePicker** for plain calendar dates. Each has a typed segment field and a calendar popover.
- A **FileInput**: a button plus a drop zone, with `accept`, `multiple`, and a client-side size cap.
- Each one submits through the form as named fields that the server reads from `FormData`.
- Each one has a label, a hint and an error, worked the same way as `Field`.
- Each one reads the locale from next-intl: date format, first day of the week, and the component's own strings.
- A real use in the templates. The records page gets a created-date range filter, kept in the URL with the existing filter state. A sample form on the overview page shows the other three.
- `bench:a11y` covers the new sample, including the keyboard walk.

## Non-goals

- **Uploading.** FileInput picks files and puts them in `FormData`. Storage, presigned URLs and progress belong to the uploads phase, which comes next.
- **Date-time and time pickers, and time zones.** Dates are plain `YYYY-MM-DD`.
- **Non-Gregorian calendars.** React Aria supports them, but the template wires only Gregorian.
- **A mobile bottom sheet in place of the popover.** React Aria's popover already places itself within the viewport.
- **Replacing the native `Select`.** It stays for short fixed lists, where the phone's own picker is better.

## Anti-goals

- An input that silently submits nothing. If JS has not loaded, the hidden fields are still in the HTML that the server renders, so the server's validation answers.
- Dates that shift by a day across time zones. Values are `CalendarDate` objects and ISO strings, and never a JS `Date`.
- A second visual language. The popovers use `Surface` level 3, the `popover-motion` easing and the alpha border tokens.
- A file input that accepts a 2 GB file and then fails in the server action. The size cap is checked on the client first, and the server checks it again.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | React Aria Components (`react-aria-components`) | One dependency, unstyled, with the strongest keyboard, focus and screen-reader handling, including date ranges. Its form-native hidden inputs fit server actions, and it localises through `I18nProvider`. It is a sizeable package, and we restyle it. |
| B | Build in-house on cmdk, native `popover` and `Intl` | No dependency. We would own about 1,500 lines, and date-range keyboard handling and announcements are exactly where hand-built pickers fail audits. |
| C | Base UI plus react-day-picker | Two dependencies with two API styles, and a weaker multi-select. |

David picked A.

## Design

### Dependency

`react-aria-components@latest` joins the `bun add` line in `dashboard-stack` (it pulls in `@internationalized/date`). The README feature list and the folder map name it.

### Files (`templates/stack/src/components/ui/`)

One component per file:

- `combobox.tsx`
- `multi-select.tsx`
- `date-picker.tsx`
- `date-range-picker.tsx`
- `file-input.tsx`
- `popover.tsx`: the shared React Aria `Popover`, styled at `Surface` level 3 and animated with `popover-motion`. It is origin-aware from `data-placement`.

Plus `src/lib/dates/calendar-date.ts`, which parses and formats ISO dates. Server code uses it to read the submitted values.

### Shared field shell

`Field` lives in the data tier (`templates/data/common/src/components/shared/field.tsx`). It wraps a text `<input>` and uses the Constraint Validation messages from `lib/forms/validity.ts`. The stack tier has no form shell. This phase adds `src/components/ui/field-shell.tsx` in the stack: the label, the hint or error, and the `describedby` wiring, with no validation of its own. The data tier's `Field` keeps its own logic and does not move onto the shell in this phase.

Each input takes `label`, `hint`, `error` and `attempt`, the same props and behaviour as `Field`:

- The hint shows until an error replaces it.
- A new `attempt` clears the client error.
- `aria-describedby` is joined with ours.

React Aria's `isInvalid`, `validationBehavior="native"` and `FieldError` carry the client side. The server error comes in through `error`. 

### State

Every input is uncontrolled by default, with `defaultValue`. Each one can also be controlled with `value`/`onChange`, which the records filter uses. React 19 resets a form after an action, so on an error the sample form passes the submitted values back as `defaultValue` and keys the form on `attempt`. The skill shows this pattern.

### Values in `FormData`

| Input | Fields |
|---|---|
| Combobox | `name` = the selected key (empty when nothing is chosen) |
| MultiSelect | `name` repeated once per key, read with `form.getAll(name)` |
| DatePicker | `name` = `YYYY-MM-DD` |
| DateRangePicker | `${name}From` and `${name}To` = `YYYY-MM-DD` |
| FileInput | `name` = each `File` |

### Combobox and MultiSelect

- `items: { id: string; label: string; description?: string }[]`, or `load(query, signal) => Promise<items>` for server search. The loader is debounced with the existing `useDebouncedValue`.
- Filtering is accent-blind, the same as ⌘K. Move the folding out of `paletteFilter` into a boolean `foldContains(text, query)` in `src/lib/command/fold.ts`, and pass it to React Aria's `filter`/`useFilter`. `paletteFilter` keeps its cmdk scoring and calls the shared fold. Its existing tests must stay green.
- MultiSelect shows its choices as chips in a React Aria `TagGroup`. Backspace in the empty text box removes the last chip. `max` caps how many can be chosen.
- An empty result shows `EmptyMessage`-style text from messages.

### DatePicker and DateRangePicker

- Typed segments plus a calendar button. `min` and `max` are ISO strings. `isDateUnavailable` is optional.
- `I18nProvider locale` comes from next-intl's locale. `PSEUDO` (`en-XA`, from `src/i18n/routing.ts`) maps to `en`. That happens in a small `ariaLocale(locale)` helper in `src/i18n/`, because captcha's mapping is a private inline check in the data tier. The first day of the week comes from the locale only, with no per-user setting.
- The range picker has optional presets: today, the last 7 days, the last 30 days and this month. The records filter uses them.

### FileInput

- A React Aria `FileTrigger` with a `DropZone` around it, plus a list of the chosen files (name and size) with remove buttons.
- `accept`, `multiple` and `maxBytes`. A file over `maxBytes`, or of the wrong type, is refused with a message, and the rest are kept.
- It writes the chosen files into a real `<input type="file" name>` through `DataTransfer`, so the form submits them. Before hydration that input is a visible native file input. It keeps working without JS and loses only the drop zone and the list.
- The sample sets `maxBytes` to 1 MB and leaves Next's default `serverActions.bodySizeLimit` (1 MB) unchanged. The skill says to raise both together and to send large files straight to storage through the uploads phase.

### Records date filter

`/records` gets `createdFrom` and `createdTo` in its URL filter state, parsed by `parseListQuery` with the other filters. Records are the stack's sample data (`src/lib/sample/records-data.ts`), so this is one filter, not one per data tier. Its `createdAt` values are ISO timestamps, and the table already shows them in UTC. So the range is in UTC and inclusive: `createdTo=2026-12-17` keeps everything before 2026-12-18T00:00Z. An invalid or reversed range is dropped, the same way a bad filter value is dropped today. Clearing the filter removes both values. The picker is controlled from the URL state. The data-views skill's filter section names it, and the skill says that a real tier's query uses the same inclusive-UTC rule.

### Overview sample

The overview gets a "New report" card. The form has a Combobox (owner), a MultiSelect (tags), a DatePicker (due), a FileInput (attachments, which are not stored) and a server action that validates the form and echoes the result through `InlineNotice`. It is the `bench:a11y` target.

### Constraints checked

- The CSP already allows `style-src 'self' 'unsafe-inline'`, so React Aria's inline popover positioning works.
- The bundle cost is measured with the performance skill's existing budget check. If the overview goes over budget, the sample card loads with `next/dynamic`.

### Messages

All our copy goes in `messages/en/inputs.json`: placeholders, the empty result, file refusals, the remove-chip label and the preset names. React Aria's built-in strings (calendar navigation, segment names) come from its own localisation through `I18nProvider`. They are a ruling, the same as Turnstile's widget text. The i18n arch rule already skips imported components.

### Architecture check

`react-aria-components` may be imported only under `src/components/ui/`. Every other file uses our wrappers, so styling and the field shell stay in one place.

### Tests

- Component tests (jsdom), one file per input:
  - Each submits the right `FormData`.
  - Each shows the hint, then the error, and a new `attempt` clears it.
  - Combobox: keyboard selection, and the async loader is aborted on a new query.
  - MultiSelect: `max`, and Backspace removes a chip.
  - Date pickers: `min`/`max`, the ISO output, and the presets.
  - FileInput: an oversize file and a wrong type are refused, and the rest are kept.
- `tests/lib/dates/calendar-date.test.ts`: parse and format round-trip, rejection of bad input, and no time-zone shift under `TZ=America/Los_Angeles`.
- Records: the range reaches the query in each data tier's existing records test.
- The architecture rule, with a fixture.
- `bench:a11y`: the overview and records routes are already bench routes. The closed state runs through the existing axe scan and keyboard walk. The bench also opens the calendar and the combobox listbox once each and scans them with axe.
- No markup tests.

### Docs

- A new `skills/dashboard-inputs/SKILL.md`. It covers which input to use when (native `Select` vs Combobox), the `FormData` shapes, reading dates on the server, file limits and Next's server-action body size (`serverActions.bodySizeLimit`), and the hand-off to uploads.
- The roadmap and the CHANGELOG.

## Left to the builder

- Whether the field shell is one shared component or repeated in each input.
- MultiSelect built on React Aria `Select` with `selectionMode="multiple"` or on `Autocomplete` with `TagGroup`, as long as typing filters and the chips can be removed.
- The exact preset list for the range picker, if a locale makes "this month" awkward.
- The sample form's copy.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- A reversed range typed into the records filter reached the URL, which dropped it, and the picker wiped what was typed. A reversed range now stays on screen as a draft with its message and is never handed on (`date-text.test.tsx`).
- A link with one end of the range filtered the table with no visible control. `/records` now names the one end and offers **Clear dates** (`records-table.test.tsx`).
- "Today" meant two days at once. The report form refused today's date late in the evening west of UTC, and the records presets counted local days against a UTC filter. The form now sends the browser's date, which the server accepts within a day of its own. The records picker counts its presets in UTC (`report.test.ts`, `date-range-picker.test.tsx`).
- A file picked before hydration was submitted but not listed. Adding another file dropped it. It now joins the list through the same checks (`file-input.test.tsx`).
- Minor, fixed: a repeated tag counted twice, and two refusals with the same text collided as React keys.

Rulings on the rest:

- During the 300 ms debounce, an async combobox shows "Nothing matches." rather than "Searching…". `load` must be stable, and the skill says so.
- After a new search, an async combobox can lose the chosen item's label. The id still submits.
- Refused files are announced but not linked by `aria-describedby`. A server file error shows with the field marked invalid, and is heard on focus.
- Two identical successful submits in a row keep the form mounted, showing the values just sent.
- The MultiSelect submits in React Aria's selection order, which is insertion order in practice.
- Partly typed segments live in React Aria's own state. An unrelated URL change while typing may reset them.

No deferred minors.

