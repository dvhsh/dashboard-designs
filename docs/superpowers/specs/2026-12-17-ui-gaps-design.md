# UI pattern gaps

Date: 2026-12-17 · Branch: `feat/dashboard-ui-gaps` · Goal phase 13

## Why

On 2026-12-17 we audited the plugin against three common UI checklists: UX patterns, visual rules and navigation styles. Most items were already covered, and this phase closes the rest. The showy marketing menus (morphing, diagonal and page-drop navigation) are out of scope, because a dashboard already has a sidebar and ⌘K.

## Goals

1. **Rules, checked where a check can see them.**
   - Sentence case: `ui-case` fails any English message of three or more words where every word is capitalised (Title Case). `UI_CASE_ALLOW` lists exceptions such as product names.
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
- **Title Case means three or more words, every one capitalised.** Two-word labels like "Sign In" slip through, but false positives on names stay rare.
- **The shared element is help title to help page.** The stack has no record detail page. The pattern stays the same for any list to detail.
- **`Disclosure` uses native `<details>`.** You get keyboard, screen-reader and find-in-page support for free. Its open animation uses `::details-content` where the browser supports it.
