# Commands: the ⌘K palette and keyboard shortcuts

Approved by David 2026-12-17 ("yes approved, go ahead"). Scope B (pages, actions, record search) picked by David; cmdk approved. First skill of `2026-12-17-skills-roadmap.md`.

## Intent

Every generated dashboard can be driven from the keyboard: ⌘K finds any page, any action on the current page, or any record, and every shortcut lives in one registry the user can read with `?`. Modelled on `cps-sh/dash` (`use-shortcut.ts`, `command-palette.tsx`), generalised: nothing assumes orgs.

## Goals

- `skills/dashboard-commands/SKILL.md`: when to add a shortcut, how to register an action or a search provider, how to check a page.
- Template code in `templates/stack/src/` for the registry, the hook, the palette, the sheet and search.
- A sample on the overview page: one page action with a shortcut, record search over the existing sample data.
- Architecture checks in `tests/architecture/rules/commands.ts`.

## Non-goals

- Nested palette pages (pick "Switch org", then a sub-list).
- Key sequences (`g` then `d`).
- User-editable key bindings.

## Anti-goals

- A shortcut firing while the user types in a field, or while another dialog is open.
- Two shortcuts on one chord.
- A shortcut that exists in code but not in the `?` sheet.
- A palette that only works with a keyboard (phones open it from a button).
- Old search responses replacing newer ones.

## Approaches

- **cmdk + in-house shortcut registry (picked).** cmdk gives combobox semantics, filtering and keyboard navigation; shortcuts are ~70 lines we own (proven in cps). One dependency.
- cmdk + a hotkey library (`tinykeys`, `react-hotkeys-hook`). Rejected: a second dependency for what cps does in one file; minimal deps.
- Hand-rolled palette. Rejected: we would own combobox a11y and fuzzy ranking.

## Design

| Part | File | Behaviour |
|---|---|---|
| Registry | `src/constants/shortcuts.ts` | `SHORTCUTS: Shortcut[]`, `Shortcut = { id; keys: string[]; label; group; scope: "global" \| "palette" }`. Keys use `"Mod"` for ⌘/Ctrl. Ships `open-palette` (Mod K), `show-shortcuts` (`?`), plus the sample action. |
| Nav | `src/constants/nav.ts` | `NAV: { href; label; keywords? }[]`, the palette's Pages group. Sample has `/overview`. |
| Limits | `src/constants/commands.ts` | `PALETTE_RESULTS_PER_KIND = 5`, `RECENTS_LIMIT = 8`; search debounce reuses `SEARCH_DEBOUNCE_MS`. |
| Chords | `src/lib/command/chord.ts` | `matchesChord(e, keys, apple)`, `formatChord(keys, apple)` (`⌘K` / `Ctrl K`), `isApple(navigator)`. |
| Recents | `src/lib/command/recents.ts` | localStorage list of `{ href, label, visits, last }`; `recordVisit`, `getRecents` ranked by frecency, `clearRecents`; tolerates bad JSON and missing storage. |
| Hook | `src/components/shared/use-shortcut.ts` | `useShortcut(id, handler)`. Ignores IME composition; ignores editable targets unless the chord has Mod or Alt; quiet while a modal other than the palette is open (palette marked `data-command-palette`); `scope: "palette"` fires only while the palette is open; throws on an unknown id; `preventDefault` on match. |
| Actions | `src/components/shared/command-actions.tsx` | `CommandActionsProvider` + `useCommandAction({ id, label, run, shortcut? })`. Registers while the calling component is mounted; a `shortcut` id also binds `useShortcut`. |
| Palette | `src/components/shared/command-palette.tsx` | cmdk `Command.Dialog`. Groups: Recent, Pages, Actions, Results. Opens on `open-palette` and from `CommandButton` (nav, touch). Escape closes and returns focus. Polite live region with the result count. Uses `ui/` primitives and theme tokens; motion from `dashboard-motion`. |
| Button | `src/components/shared/command-button.tsx` | Opens the palette; shows `formatChord` of `open-palette`. |
| Sheet | `src/components/shared/shortcut-sheet.tsx` | Opens on `show-shortcuts`; lists `SHORTCUTS` by group with platform keys. |
| Search | `src/lib/command/providers.ts`, `src/app/api/command-search/route.ts` | `SearchProvider = { kind; title; search(q, signal) => Promise<CommandResult[]> }`; `CommandResult = { id; label; href; hint? }`. Route runs providers with `Promise.allSettled`, caps each at `PALETTE_RESULTS_PER_KIND`, passes `request.signal`, 499 on abort; a failing provider drops out, others still return. Sample provider wraps `searchSample`. |
| Client query | `src/lib/query/command-search.ts`, `queryKeys.commandSearch(q)` | `useQuery` with `signal`, `placeholderData: keepPreviousData`, enabled only for a non-empty debounced query. |

Wiring: the root layout mounts `CommandActionsProvider`, `CommandPalette` and `ShortcutSheet` inside `QueryProvider` (SKILL.md and `dashboard-stack` show the edit, as with `QueryProvider`).

## Checks

- `checkKeydownListeners`: `addEventListener("keydown"` or `"keyup"` on `document` or `window` outside `use-shortcut.ts` fails. Element `onKeyDown` stays allowed (widgets need it).
- `checkShortcutIds`: every `useShortcut("x")` and `shortcut: "x"` literal must be an id in `SHORTCUTS`.
- `checkNavRoutes`: every `NAV` href matches a page route.
- Unit test: no two `SHORTCUTS` share a normalised chord within one scope.

## Constraints

- Arrow functions, file headers, JSDoc, tests in `tests/` mirroring `src/`, no tests for markup or styling alone.
- Dependency added: `cmdk`. Nothing else.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, build.
- No Cloudflare deploys.

## Calls made (Claude's)

- Shortcut and recents logic follow cps; frecency = visits weighted by recency.
- `?` uses `keys: ["?"]` (Shift implied by the key), fires outside text fields only.
- The keydown check exempts element handlers; only global listeners must go through the registry.

## Settled after the builder check (Claude's calls)

- **Modal detection:** the hook queries the DOM for an open modal: `[role="dialog"][data-state="open"]`, `[role="alertdialog"][data-state="open"]`, `[aria-modal="true"]`, `dialog[open]`, minus Radix popper wrappers (non-modal popovers) and the palette (`data-command-palette`). No dialog registry. cmdk brings `@radix-ui/react-dialog` transitively; that is part of the cmdk dependency, not a second one.
- **Existing search stays.** `SearchBox` and `/api/search` remain the performance sample (virtualized list). `/api/command-search` returns a grouped, capped shape; its sample provider calls `searchSample`, so the data is shared, not the route.
- **NAV is checked.** A third check, `checkNavRoutes`: every `NAV` href must match a `page.tsx` under `src/app` (route groups ignored).
- **Sample action:** a client component on the overview page registers "Refresh activity" (`refresh-activity`, Alt R), which invalidates `queryKeys.activity()`. Server pages add actions by rendering a small client child; the provider is client-only.
- **Recents:** the palette records a visit on every pathname change (`usePathname`) whose path is in `NAV`, labelled from `NAV`; record links picked in the palette are recorded too.
- **All four apps** run the palette and pass the route tests; the 499-on-abort test is a unit test of the handler, so it runs the same everywhere.
- **`?`** matches on `e.key`, so it works on any layout that types `?`.

## Left to the builder

Frecency formula, cmdk filter tuning, sample action choice, exact check regexes.

## Verification

Plugin check; the four generated apps: typecheck, lint, tests, `next build` (pg) and OpenNext build (d1). One review at the end.

## Review (2026-12-17)

Built as planned, with these changes: `command-actions.tsx` is `command-actions-provider.tsx` (file named for its first component); `useShortcut` takes `undefined` to bind nothing, so an optional action shortcut needs no conditional hook; a `useReturnFocus` hook returns focus on close, because cmdk's Radix dialog has no trigger and would leave focus on the body; the palette marker sits on the cmdk root inside the dialog, and the modal check looks inside each modal for it; the `?` sheet is a filterable cmdk dialog (no dialog primitive in `ui/`, and jsdom has no `showModal`); Option-chords on a Mac match through `e.code`.

Fixed after review, each with a test that failed first: a shortcut shared by two registrations of one id now fires once, for the winner; a slow provider times out after `PROVIDER_TIMEOUT_MS` (3 s) instead of stalling every group; "No results" no longer shows over server results; the result count is never the previous search's, and its live region exists before the palette opens; plain keys fire from checkboxes, radios and buttons; AltGr-typed `?` matches; `nav-routes` handles optional and required catch-alls and parallel slots; `keydown-listeners` also catches `globalThis`, `document.body` and `onkeydown =`; a test pins cmdk forwarding the palette marker; SKILL.md states the Option-chord trade-off.

No deferred minors.
