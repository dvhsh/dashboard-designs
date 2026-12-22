---
name: dashboard-commands
description: Use when adding or reviewing keyboard shortcuts, the command palette, page actions or record search in a dashboard-designs app - anything a user should reach from the keyboard - or when a shortcut fires while typing, two shortcuts collide, or a page has actions the palette cannot find. Stage 3 of the dashboard-designs flow. Triggers on "command palette", "cmd k", "⌘K", "ctrl k", "cmdk", "keyboard shortcut", "keybind", "hotkey", "shortcut sheet", "jump to", "quick search", "keydown".
---

# Dashboard commands

Every dashboard can be driven from the keyboard. ⌘K (Ctrl K elsewhere) opens a palette that finds any page, any action on the current page, or any record. Every shortcut lives in one registry, and `?` shows them all. The palette is `cmdk`; shortcuts are in-house. `tests/architecture/rules/commands.ts` fails the mistakes a static check can see. Never add an allowlist entry for a command rule.

| File | Use |
|---|---|
| `src/constants/shortcuts.ts` | `SHORTCUTS`: every shortcut (`id`, `keys`, `label`, `group`, `scope`) |
| `src/constants/nav.ts` | `NAV`: the pages the palette lists (`href`, `label`, `keywords?`) |
| `src/constants/commands.ts` | `PALETTE_RESULTS_PER_KIND` (5), `RECENTS_LIMIT` (8), `PROVIDER_TIMEOUT_MS` (3000) |
| `src/lib/command/fold.ts` | `foldSearch`, `foldContains`: accent- and case-blind matching, no cmdk import |
| `src/lib/command/palette-filter.ts` | `paletteFilter`: the palette's filter around cmdk's scorer |
| `src/lib/command/chord.ts` | `matchesChord`, `formatChord` (`⌘K` / `Ctrl K`), `isApple` |
| `src/lib/command/recents.ts` | recent pages in localStorage, ranked by frecency |
| `src/lib/command/providers.ts` | `searchProviders`, `runProviders`: record search by type |
| `src/app/api/command-search/route.ts` | `GET ?q=` → `{ groups }`; 499 when cancelled |
| `src/components/shared/use-shortcut.ts` | `useShortcut(id, handler)`: the only global key listener |
| `src/components/shared/command-actions-provider.tsx` | `CommandActionsProvider`, `useCommandAction` |
| `src/components/shared/command-palette.tsx` | the palette |
| `src/components/shared/command-button.tsx` | opens the palette by touch or click |
| `src/components/shared/shortcut-sheet.tsx` | the `?` sheet |

## 1. Shortcuts: registry first

Add the entry to `SHORTCUTS`, then bind it with `useShortcut(id, handler)`. An id that is not in the registry throws at runtime and fails `shortcut-ids`. The `?` sheet reads the registry, so a registered shortcut is always documented.

```ts
// src/constants/shortcuts.ts
// label and group are message keys (dashboard-i18n); the sheet translates them.
{ id: "new-invoice", keys: ["Mod", "Shift", "I"], label: "billing.shortcuts.newInvoice", group: "billing.shortcuts.group", scope: "global" },
```

```tsx
useShortcut("new-invoice", () => setOpen(true));
```

- `Mod` is ⌘ on Apple and Ctrl elsewhere. Write the key last, as it appears on the keycap.
- **Plain keys** (`?`, `/`, `j`) never fire inside text fields. Use them for global, non-destructive actions only.
- **Chords with Mod or Alt** fire everywhere, fields included. Use them for anything a user may want while typing. An Alt chord takes that character from typing on a Mac (Option+R no longer types ®), so prefer Mod chords for anything used inside fields.
- Plain keys work on layouts that type them with AltGr (it reports as Ctrl+Alt). Checkboxes, radios and buttons are not text fields: plain keys still fire from them.
- Shortcuts stay quiet while any other modal is open, so a dialog keeps its focus trap and Escape. `scope: "palette"` shortcuts fire only while the palette is open.
- Never shadow a browser or OS chord (⌘T, ⌘W, ⌘L, ⌘R, Ctrl Tab). A unit test fails two shortcuts on one chord in one scope.
- `document` or `window` key listeners anywhere else fail `keydown-listeners`. Element `onKeyDown` handlers (a list's arrow keys, a field's Enter) are fine.

## 2. The palette

Mount it once, lazily (`LazyCommandPalette` loads cmdk after the page, outside every route's first load). In `src/app/[locale]/layout.tsx`, inside `<QueryProvider>`:

```tsx
<QueryProvider>
  <CommandActionsProvider>
    {children}
    <LazyCommandPalette />
    <ShortcutSheet />
  </CommandActionsProvider>
</QueryProvider>
```

Groups, top to bottom: **Recent** (only before typing), **Pages** (from `NAV`), **Actions** (from the current page), **Results** (record search, one group per type). Escape closes it and focus returns to where it was. Phones have no ⌘K: put `<CommandButton />` in the header.

## 3. Pages

Add every top-level page to `NAV`; a page reached from another page goes in `PARENT_LINKED` instead (`dashboard-governance`). An href with no `page.tsx` fails `nav-routes` (route groups are ignored, `[param]` matches one segment). Add `keywords` for words users search that the label lacks (`Billing` → `["invoices", "payments"]`). Visiting a `NAV` page records it as recent. Matching ignores accents and case on both sides (`paletteFilter` in `src/lib/command/palette-filter.ts`, around cmdk's own scorer), so "resume" finds "Résumé". Typos are not forgiven beyond cmdk's gaps (`stg` finds `Settings`).

## 4. Page actions

A page's actions appear only while it is open. If two mounted components register one id, the last one wins: it alone is listed and answers the shortcut. Register them from a client component; a server page renders a small client child that returns `null`:

```tsx
"use client";
export const RefreshAction = () => {
  const t = useTranslations("overview.activity");
  const client = useQueryClient();
  useCommandAction({
    id: "refresh-activity",
    label: t("refresh"),
    shortcut: "refresh-activity",
    run: () => void client.invalidateQueries({ queryKey: queryKeys.activity() }),
  });
  return null;
};
```

Label actions as verbs ("Archive all", "Switch organisation"). An app with organisations adds "Switch organisation" this way; nothing in the palette assumes orgs. Destructive actions still confirm (`HoldToConfirm`, `dashboard-motion`).

## 5. Record search

Add one provider per record type to `searchProviders`. A provider must pass `signal` to its database or `fetch` call, and return at most a few rows (`runProviders` caps each group at 5):

```ts
{
  kind: "users",
  title: "nav.users", // a message key; the palette translates it
  search: async (q, signal) =>
    (await findUsers(q, { limit: 5, signal })).map((u) => ({ id: u.id, label: u.name, href: `/users/${u.id}`, hint: u.email })),
}
```

Providers run in parallel. One that throws, or takes longer than `PROVIDER_TIMEOUT_MS`, drops out and the rest still answer. Search is debounced (`SEARCH_DEBOUNCE_MS`), cancelled when the text changes, and announces its result count (`dashboard-performance`). Check permissions inside the provider: the palette shows whatever it returns.

## Check a page

```bash
bun run test tests/architecture
```

Then press ⌘K and `?` on the page, type in a field and check that plain-key shortcuts stay quiet, open a dialog and check that shortcuts wait for it, and open the palette from `CommandButton` on a phone-sized window.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
