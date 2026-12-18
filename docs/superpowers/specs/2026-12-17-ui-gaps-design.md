# UI pattern gaps

Date: 2026-12-17 · Branch: `feat/dashboard-ui-gaps` · Goal phase 13

## Why

On 2026-12-17 we audited the plugin against three common UI checklists: UX patterns, visual rules and navigation styles. Most items were already covered, and this phase closes the rest. The showy marketing menus (morphing, diagonal and page-drop navigation) are out of scope, because a dashboard already has a sidebar and ⌘K.

## Goals

1. **Rules, checked where a check can see them.**
   - Sentence case: `ui-case` fails any English message of two or more words where every word is capitalised (Title Case). `UI_CASE_ALLOW` lists exceptions such as product names.
   - Left-align long text: `text-align` fails `text-justify` anywhere, and `text-center` on a `<p>`.
   - Tight headlines, regular body text: a theme test holds `text-xl` and larger to a line height of at most 1.25 times the size, and `text-base` to at least 1.4.
   - More space above a heading than below it: the MDX `Heading` sets `mt-5 mb-2`, and the design skill states the rule.
   - Baseline alignment: rows that mix text sizes use `items-baseline`. This is a written rule only, applied to the overview stats.
   - Keep Delete far from Save: the destructive action sits on the opposite edge of the row, or in a separate Danger section. This is a written rule only.
2. **Muted dark mode.** In the dark theme, the accent, danger, warning and success colours have lower oklch chroma than in the light theme. A theme test enforces this.
3. **Shared-element transitions.** React `<ViewTransition name>` wraps both the help index link title and the help page `<h1>`, with no Next config, because the flag was removed in 16.3 and transitions now work in the App Router by default. Reduced motion turns the animation off: `::view-transition-group(*)` gets `animation: none`.
4. **Menu aim.** `inSafeTriangle(point, origin, box)`, `createAim` and `useMenuAim()` in `src/lib/ui/menu-aim.ts` keep a hover submenu open while the pointer heads toward it. `HoverMenu` (motion folder, with a gallery tile) uses them.
5. **Progressive disclosure.** `Disclosure` (`src/components/shared/disclosure.tsx`) wraps a native `<details>/<summary>`, so it works with a keyboard, a screen reader and no JS. It takes `summary`, `defaultOpen` and `children`. Settings puts Delete account in a danger section behind one, which also keeps Delete away from Save.
6. **Change highlighting.** `useChangeFlash(value)` returns `data-changed` for 1.2 s after the value changes (never on the first render). `.change-flash` in `theme.css` fades an accent tint. Under reduced motion it shows the tint without the fade. It goes on the notification bell's unread count, because the overview stats don't change while the page is open. It's a halo (box-shadow), not a fill, so it also shows on an accent badge.
7. **Phone navigation.**
   - `TabBar` (`src/components/shared/tab-bar.tsx`) is a fixed bottom bar below `lg` with the `NAV` items marked `tab: true` (at most 4). It marks the current page, sets `--bottom-bar-h`, and pads for the safe area.
   - The layered drawer: a `NavItem` can have `children`. In the drawer, such an item opens a second layer (`MenuMorph` panel) with a Back button. The sidebar lists the children inline under their parent.

## Non-goals

Morphing, diagonal or page-drop menus. A safe triangle for click menus (they don't need one). Rewriting existing copy beyond what `ui-case` flags.

## Rulings

- **Delete far from Save and baseline alignment are written rules only.** A static check can't see layout distance or which flex rows mix text sizes. If this is wrong, a reviewer has to catch it by eye.
- **Title Case means two or more words, every one capitalised (tightened 2026-12-18).** Names in `UI_CASE_ALLOW` are removed from a message before it is judged, so "Open Acme Cloud" passes with "Acme Cloud" allowed. Legal document names ("Privacy Policy", "Refund Policy") are on the list.
- **The shared element is help title to help page.** The stack has no record detail page. The pattern stays the same for any list to detail.
- **`Disclosure` uses native `<details>`.** You get keyboard, screen-reader and find-in-page support for free. Its open animation uses `::details-content` where the browser supports it.

## Review

One Opus review of the whole branch. Fixed, each with a test that failed first:

- **Fixed bottom overlays covered the tab bar** (toaster, floating toolbar, cookie banner). They now carry `above-bottom-bar`, which lifts them by `--bottom-bar-h`, and a new architecture rule `bottom-bar` fails any `fixed … bottom-*` class list without it (`tests/rules/mobile.test.ts`).
- **`HoverMenu` was not operable by keyboard.** It now follows the disclosure pattern: `aria-expanded` plus `aria-controls`, and no `aria-haspopup`. ArrowRight opens the submenu and moves focus into it. Escape or ArrowLeft closes it and returns focus to the item. Leaving with the pointer keeps it open while focus is inside (`hover-menu.test.tsx`).

Found during the build: the help index called `sharedName` from a client module during prerender. It moved to `src/lib/ui/shared-name.ts`, and `next build` now passes.

Rulings on the rest:

- **The drawer reopening on a sub-layer** is not a bug. The test passed before any change, because the sheet unmounts its content on close. The test stays as a guard.
- **The 8 px gap between items and the submenu**: the 300 ms aim delay covers the crossing. No change.
- **Other review notes are left as they are:**
  - A badge that appears for the first time shows its halo without a fade.
  - The chevron is mirrored in CSS in `Disclosure` but with `rtl:` classes in `NavList`.

  These are known limits of static checks or cosmetic, and the spec already records them as tradeoffs.

No deferred minors.

## Revisited 2026-12-18

- `ui-case` now checks two-word labels and removes allowed names from inside a message before judging it.
- `text-align` and `bottom-bar` read every `className` value through `classValues`, including `cn()`, `clsx()` and template literals.
