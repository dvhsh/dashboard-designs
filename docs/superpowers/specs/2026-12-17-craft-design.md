# Craft: design

Date: 2026-12-17 · Branch: `feat/dashboard-craft` · Tier: stack (`templates/stack`) plus the data tier's `Field`

## Intent

David checked two "UI details that matter" lists against the plugin. Most items are already covered:

- tabular numbers;
- concentric radius;
- three-layer shadows;
- origin-aware popovers;
- strong ease-out;
- masked scroll edges (`ScrollPeek`);
- the `Press` button;
- one primary button;
- icon labels;
- `autocomplete`;
- recents in the palette.

Four items are missing and cost little, so this phase adds them:

1. **Alpha borders.** `--color-border` is a solid grey. On a tinted or raised surface it reads as a muddy line. A translucent border takes on the surface beneath it.
2. **Balanced text.** Headings break with one word alone on the last line. Paragraphs end on a single orphan word.
3. **Inline validation.** A field with a mistake says so only after submit. It should say so when the person leaves the field.
4. **Forgiving palette search.** "resume" should find "Résumé", and "Reglage" should find "Réglage". cmdk's scorer already tolerates gaps (`stg` finds `Settings`), but it treats accents as different letters.

Optical centering is guidance only. No code can know which glyph is lopsided.

## Goals

- `--color-border` is the neutral hue at an alpha in both schemes. More contrast (`prefers-contrast: more`) and forced colors keep a solid border.
- `h1` to `h6` balance. `p`, `li`, `dd`, `figcaption` and `blockquote` use `pretty`. Both live in the base layer, so a page needs nothing extra.
- `Field` checks its input with the browser's own constraint validation (`required`, `type="email"`, `minLength`, `maxLength`, `pattern`) when focus leaves the field. After a field has shown an error, it re-checks on every keystroke and clears the error as soon as the value is valid. Typing never shows a new error. A server error for a field shows until the person edits that field.
- The palette's matching folds case and diacritics on both sides, then scores with cmdk's own `defaultFilter`.
- `dashboard-polish` gains items 18 to 21: alpha borders, balanced text, optical centering and inline validation. The palette item goes in `dashboard-commands`.

## Non-goals

- **Sticky save bar.** The template has no long form. The a11y skill already covers a sticky bar's scroll padding.
- **Smart defaults as a rule.** They depend on the domain, so no check can hold them.
- **Live preview, total price, address autocomplete.** These are commerce features, and the template has no such page.
- **Typo tolerance beyond cmdk's scorer.** That would mean edit distance and a new dependency.
- **Client validation replacing the server.** Server actions stay the authority. A form without JavaScript behaves as it does today.

## Anti-goals

- A field that shouts while the person is still typing their first attempt.
- A border that disappears in high-contrast or forced-colors mode.
- Browser-default validation bubbles. The forms keep `noValidate`, and messages come from our translations.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Constraint Validation API inside `Field`, with a `validity` flag mapped to a message key | No schema on the client. The rules are the attributes the form already sets. Only the generic messages are available. |
| B | Run the server's zod schema on the client | Exact parity, but zod and auth constants go to the client bundle, and the schema lives in a server file. |

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | A `filter` prop on `Command.Dialog` that folds both strings and calls `defaultFilter` | Keeps cmdk's ranking. About 10 lines. |
| B | Add accent-free copies to `keywords` | Every item has to remember to do it, and the query stays unfolded. |

## Design

### Borders (`theme.css`)

- `--color-border: light-dark(oklch(0.5 0.01 265 / 0.16), oklch(0.9 0.01 265 / 0.14))`. The builder may tune the alpha within ±0.04 so that a border on `surface-1` and on `dominant` looks no weaker than today's.
- The `prefers-contrast: more` block keeps its solid values. `--color-input` stays `var(--color-border)`.
- Forced colors already maps borders to `CanvasText`. Nothing changes there.

### Text wrap (`theme.css` base layer)

```css
:where(h1, h2, h3, h4, h5, h6) { text-wrap: balance; }
:where(p, li, dd, figcaption, blockquote) { text-wrap: pretty; }
```

### Field (`data/common/src/components/shared/field.tsx`)

- It becomes `"use client"`; it is already rendered only inside client forms.
- `fieldMessage(validity: ValidityState, input: { minLength, maxLength }): string | undefined` lives in `src/lib/forms/validity.ts` (data tier). Each validity flag maps to a message key:

  | Flag | Key |
  |---|---|
  | `valueMissing` | `errors.fieldRequired` ("Fill in this field.") |
  | `typeMismatch` (email) | `errors.fieldEmail` |
  | `typeMismatch` (other) | `errors.fieldFormat` |
  | `tooShort` | `errors.fieldShort?min=N` |
  | `tooLong` | `errors.fieldLong?max=N` |
  | `patternMismatch` | `errors.fieldFormat` |
  | valid | `undefined` |

  The new keys go in the stack's `errors.json`: `fieldRequired`, `fieldFormat`, `fieldShort` ("Use at least {min} characters."), `fieldLong` ("Use at most {max} characters.") and `fieldEmail` ("Enter an email address."). All of them are stack keys, so the stack does not depend on account messages.
- Local state: `local?: string` and `edited: boolean`.
  - On `blur`, set `local = fieldMessage(...)`.
  - On `input`: if `local` is set, recompute it (it can only clear or change, never appear from nothing). Set `edited = true`.
- Error shown: `local ?? (edited ? undefined : error)`. `edited` resets when the optional `attempt` prop (the form state object) changes, so a resubmit that returns the same error string shows it again.
- `aria-invalid` and `aria-describedby` follow the error that is shown. The error `<p>` keeps its id.
- Caller `onBlur` and `onInput` handlers still run.

### Palette (`stack/src/components/shared/command-palette.tsx`)

- `foldSearch(s: string): string` in `src/lib/command/fold.ts`: NFD, strip `\p{M}`, lowercase.
- `paletteFilter(value, search, keywords) => defaultFilter(foldSearch(value), foldSearch(search), keywords?.map(foldSearch))`, passed as `filter` to `Command.Dialog`. Server-side record results are unaffected: their own route decides matches.

### Docs

- `dashboard-polish`: table rows 18 to 21, plus short sections.
  - **Optical centering:** a play triangle in a circle moves right by about 1/12 of the icon box. A leading icon in a button gets `ps` one 4px step smaller than `pe`. Check by eye at 200%.
  - **Alpha borders:** do not hard-code a grey for a hairline. Use `border` (the token) or `border-<role>/NN`.
  - **Balanced text:** set by the base layer. Use `text-wrap: wrap` only for text that must fill the box, such as a log line.
  - **Inline validation:** the attributes are the rules. Put `required`, `type` and `minLength` on the field, and the server schema matches them.
  - The skill now has 21 items, so update the description and the count.
- `dashboard-commands`: matching folds accents and case.
- CHANGELOG.

### Tests

- `tests/lib/forms/validity.test.ts`: each flag gives its key, including `min` and `max`. A valid state gives `undefined`.
- `tests/components/shared/field.test.tsx` (jsdom):
  - No error while typing the first time.
  - The error appears on blur for an empty required field.
  - Typing a valid value after the error clears it without another blur.
  - A server error hides once the field is edited.
  - A new `attempt` with the same error shows it again.
  - `aria-invalid` follows the shown error.
- `tests/lib/command/fold.test.ts`: `"Résumé"` folds to `"resume"`. `paletteFilter("Réglages", "regl")` scores above 0, and so does a match on keywords.
- `tests/architecture/theme.test.ts` (the mirror rule only maps `.ts` sources, so a CSS check lives with the project-wide tests): `--color-border` carries an alpha in both `light-dark` arms, and the `prefers-contrast` value has none. This is the one CSS assertion, because a later "fix" that makes it solid again would undo the goal silently.
- No test for `text-wrap`: it is declarative CSS with nothing to break in logic.

### Made during the build

- **`Field` gains `hint`.** Four forms passed a hint ("At least 12 characters") through `error`. That marked the field invalid before anything was wrong, and with the edit rule it would vanish on the first keystroke. Hints now go in `hint`: muted, linked by `aria-describedby`, and replaced by an error when there is one.
- **The mail border stays solid.** Mail clients drop alpha, so `MAIL_TOKENS.border` is the translucent token flattened over `surface-1`: `oklch(0.92 0.002 265)`. `tests/lib/mail/theme.test.ts` checks the flattening instead of string equality for a translucent token.

## Left to the builder

- The exact alpha values, within the range above.
- Whether `fieldMessage` reads `minLength` from the element or from props.
- Wording of the skill sections. It must follow the house style.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- A new submit result reset only the edit flag. A client error from before the submit stayed, and it outranked the server's answer. A password manager filling the field with no input event set this up. A new `attempt` now clears the client error too (`field.test.tsx`, "a new attempt clears a stale client error").
- A caller's `aria-describedby` replaced the link to the error or hint. The two now join (`field.test.tsx`, "a caller's aria-describedby is kept").
- `ß` survived the fold, so "strasse" missed "Straße". It now folds to `ss`, and `ẞ` folds the same way (`fold.test.ts`).

Rulings on the rest:

- Over white, the light border flattens to L 0.92, where the old solid value was 0.9. Input outlines were under 3:1 before this branch and are a step lower now. More contrast swaps in solid borders at 0.55 and 0.65, and forced colours paints system colours. A person who needs the stronger edge gets it there. A separate input-border token is its own design decision.
- Flags beyond the ones mapped (`rangeUnderflow`, `stepMismatch`, `badInput`) show "Check the format.". No `Field` in the template takes a number or a date. Whoever adds one adds the keys, and the fallback still names a problem rather than nothing.

No deferred minors.
