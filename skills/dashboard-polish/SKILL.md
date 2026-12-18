---
name: dashboard-polish
description: Use before shipping a page in a dashboard-designs app, or when reviewing one that works but looks unfinished - too many alignment edges, no link preview, janky animation, greys of different hues, a button label that wraps, a gradient with bands, zeros that read as O, overlapping items that fade through each other, a selection or highlight that does not stand out, a missing focus ring, sideways scroll, thin small text, colour-only urgency, a full-screen layout that jumps on a phone, grey shadows on a coloured surface, quote marks that break the text edge, a heading with one word on its last line, a hairline that looks muddy on a tinted surface, an icon that looks off-centre, or a form that only says what is wrong after submit. Also when thin-text, preview-image or focus-ring fails. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-pages, dashboard-email, dashboard-auth-methods, dashboard-principles, dashboard-a11y, dashboard-mdx and dashboard-i18n. Triggers on "polish", "before publish", "finishing pass", "looks unfinished", "og image", "preview image", "link preview", "svh", "dvh", "slashed zero", "hanging punctuation", "text-wrap", "balance", "orphan", "optical centering", "alpha border", "inline validation", "eased gradient", "tinted shadow", "focus ring", "font-light", "thin text".
---

# Dashboard polish

The last pass over a page, after it works and passes every other rule. Twenty-one items. The template already does the ones it can do once (the **Done** column); three are checks in `tests/architecture/rules/polish.ts`; the rest you look for by eye. Never add an allowlist entry for a polish rule.

| # | Item | Done | You check |
|---|---|---|---|
| 1 | Fewer alignment lines | | Count the distinct left edges on the page |
| 2 | Meta tags and a preview image | `src/app/opengraph-image.tsx`, `metadata` on every page | Title and description name the page; `preview-image` |
| 3 | 24 fps or more | Motion tokens animate transform and opacity | No animated `width`, `height`, `top`, `box-shadow` or `filter` |
| 4 | All shades the same hue | Neutrals use the accent hue (265) | A new grey takes hue 265 too |
| 5 | Buttons on one line | `button` and `[role="button"]` don't wrap | Labels short enough for 393 px; content buttons add `whitespace-normal` |
| 6 | Eased gradients | `spotlight` and `shimmer` | Any new gradient has eased stops |
| 7 | Slashed zeros in code | `code`, `kbd`, `pre`, `samp`, `.font-mono` | IDs and keys sit in one of those |
| 8 | Fade overlaps as a group | | Fade the wrapper, not each overlapping child |
| 9 | Highlights stick out | `::selection`, `mark` on the accent | Search matches use `<mark>` |
| 10 | Use the design system | `dashboard-design` rules | Nothing to add |
| 11 | Keep the focus ring | Palette inputs replace their outline with an inset ring | `focus-ring` |
| 12 | Nothing scrolls sideways | `bench:mobile` | Run it |
| 13 | No thin small text | | `thin-text` |
| 14 | Urgency in words | | Every status colour has a word beside it |
| 15 | Full screens in `svh` | `AppShell`, scroll boxes and the offline page use `svh` | Page frames and in-page scroll boxes `svh`, overlays `dvh` |
| 16 | Tint shadows on colour | Shadows use the neutral hue | Add `tint-shadow-accent` on an accent surface |
| 17 | Hang the quote marks | `blockquote` hangs (Safari) | `hang-quote` on a quote that opens with a mark (a no-op where Safari already hangs it) |
| 18 | Translucent borders | `--color-border` is the neutral hue at an alpha | Hairlines use `border` or `border-<role>/NN`, never a solid grey |
| 19 | Balanced text | Headings `balance`, body text `pretty` | Text that must fill its box sets `text-wrap: wrap` |
| 20 | Optical centering | | Lopsided glyphs nudged; check at 200% |
| 21 | Say what is wrong on leaving a field | `Field` checks on blur and clears as soon as it is fixed | Rules sit on the field as attributes; hints go in `hint`, not `error` |

## 1. Alignment lines

Every distinct left edge is a line the eye has to track. Put labels, values and buttons in a section on one edge. Use one gutter, the page's `px-4`, not a mix of `px-3` and `px-5`. Centre only a lone empty state or a dialog. A card's content lines up with the page heading, not with the card's border. Before shipping, trace the left edges down the page; three or four is plenty.

## 2. Meta tags and the preview image

- Every page already exports `metadata` with a unique `title` (`metadata`). Add a `description` to any page you'd share.
- `src/app/opengraph-image.tsx` draws the preview for every route from `PWA_APP` (name, description, page colours). Next adds `og:image` and `twitter:image`. It is generated at build time, on Node and on Workers. It uses the image renderer's built-in font, not Inter; to match the app, read a font file from the repo and pass it in `fonts`.
- The root layout sets `metadataBase: new URL(env.APP_URL)`, so the image URL is absolute. Without it, Next falls back to `localhost` off Vercel and the preview breaks. The value is read at build time: set `APP_URL` in the build, not only at runtime (a Coolify build variable; the Workers build step's env). A build that skips env validation bakes in `http://localhost:3000`.
- A page with its own image: put an `opengraph-image.tsx` in its folder.
- `preview-image` fails when there is no `src/app/opengraph-image` (`.tsx`, `.ts`, `.jsx`, `.js`, `.png`, `.jpg`, `.jpeg` or `.gif`). An app whose root layout lives in a route group still keeps the image at `src/app/`.

## 3. 24 fps or more

Animate only `transform` and `opacity`, and only through the motion components and tokens (`dashboard-motion`). Layout properties, `box-shadow` and `filter` make the browser repaint every frame, and a phone drops below 24 fps. To grow a shadow on hover, fade in a second shadow layer with opacity. Check in the Performance panel with 4× CPU throttling: no long frames during the animation. The one exception is the skeleton `shimmer`, which moves `background-position` on a small, short-lived box.

## 4. One hue for every shade

Greys with a different hue from the accent read as dirty. Every neutral in `theme.css` is `oklch(L C 265)` with low chroma, the accent's hue. A new neutral token uses hue 265 and a chroma of 0.01 or less. Status colours (danger, warning, success) and chart colours are the only other hues.

## 5. Buttons on one line

A wrapped button label looks broken and makes a row of buttons uneven. `theme.css` sets `white-space: nowrap` on buttons at zero specificity. Fix a long label by shortening it ("Delete" not "Delete this record permanently"). A button that holds content rather than a label (a clickable row, a card, a menu item with a description, a trigger showing a value) adds `whitespace-normal` so it wraps inside its box. Check at 393 px: a label that no longer fits shows up as sideways scroll in `bench:mobile`.

## 6. Eased gradients

A linear gradient with two stops shows a hard edge where it starts and stops (banding). Add stops along an ease curve: about 0%, 19%, 34%, 54%, 75% and 100%, with the opacity falling off fast at first and then slowly. `spotlight` uses exactly those stops; `shimmer` mirrors the same fall-off on both sides of its bright band. Copy `spotlight` for a new gradient, as a utility in `theme.css`.

## 7. Slashed zeros

IDs, keys, hashes and codes mix 0 and O. `theme.css` gives `code`, `kbd`, `pre`, `samp` and `.font-mono` the `slashed-zero` feature. Put a record ID or an API key inside `<code>`, not in a plain `<span>`. Inter has a slashed zero; if you change the font, check that it has one.

## 8. Fade overlaps as a group

When stacked items (avatars, a toast stack, a card over a card) fade one by one, you see through each into the next, and they look muddy. Fade the wrapper as one layer. With `motion`, animate `opacity` on the parent, not on each child. For a fixed overlap, add `isolate` to the wrapper so the items composite together first.

## 9. Highlights

Text selection and `<mark>` use the accent at 30% and 22%, so both show on every surface, in light and dark. Show search matches with `<mark>`, not bold or a colour alone. Don't restyle `::selection` per component.

## 10. Use the design system

Every value comes from `theme.css`. `dashboard-design` already fails raw colours, arbitrary values, off-scale spacing and stray shadows.

## 11. Keep the focus ring

Every focusable control shows where focus is. `outline-none` alone fails `focus-ring`. Put a replacement in the same class list: `focus-visible:ring-2` (with `focus-visible:ring-inset` inside a box), a `focus-visible:outline-*`, a border or a shadow. A border colour change on a 1 px border is too faint to count; prefer the ring. `outline-hidden` counts as removing it too. Check by tabbing through the page; every stop must show.

## 12. Nothing scrolls sideways

`bench:mobile` fails a page wider than the screen at 393 px, and it does not need a separate check (`dashboard-mobile`). Common causes are a long unbroken string (wrap it with `break-all` inside `<code>`), a fixed-width table (use `DataTable`), and a wide row of buttons (wrap the row, not the labels).

## 13. No thin small text

Weights under 400 turn small text into hairlines on ordinary screens and in dark mode. `font-thin`, `font-extralight` and `font-light` in any string in `src/`, and `font-weight` 100 to 300 in a stylesheet, fail `thin-text`. Make text quieter with `text-muted-fg`, not a lighter weight. The smallest size is `text-xs` (12 px), at `font-normal` or heavier.

## 14. Urgency in words

Red is not a message: some people can't see it, and screen readers don't read it. Every status colour has a word beside it: "Overdue", "Failed", "3 days left". Lead with what happened and what to do ("Payment failed. Update the card"), not "Error". Make the word urgent, not the font: no all-caps, no exclamation marks.

## 15. Full screens in `svh`

On a phone the browser bar shows and hides as you scroll. `vh` and `h-screen` are taller than the screen while it shows (fails `viewport-units`).

- **`svh`** is the height with the bar shown. It never changes, so nothing jumps. Use it for page frames, full-height layouts and scroll boxes inside a page: `AppShell` is `min-h-svh`, `DataTable` and `WindowedList` default to `max-h-svh`.
- **`dvh`** follows the bar as it moves. Use it for things pinned to the visible area that must reach its edge, like sheets, drawers and the palette list (`h-dvh`, `max-h-dvh`).

## 16. Tint shadows on colour

A grey shadow under a blue surface looks dirty. The elevation shadows use the neutral hue, never pure black. The `surface-N` utilities draw their shadow from `--shadow-tint`; on an accent or status surface add `tint-shadow-<role>`: `surface-2 bg-accent tint-shadow-accent`. The layers keep their own strength (4% to 16%), so the shadow gets no heavier.

## 17. Hang the quote marks

A quote that opens with a mark looks indented by one character. The letters, not the mark, should line up with the text above. `blockquote` hangs its mark in Safari (`hanging-punctuation`). Other browsers need `hang-quote` on the paragraph that starts with the mark; it pulls the first line out by one quote mark's width (0.42em, measured for Inter: re-measure if you change the font). It does nothing where the browser hangs the mark itself, so Safari never hangs it twice.

## 18. Translucent borders

A solid grey line drawn over a tinted or raised surface looks muddy, because the line is lighter or darker than its surroundings in a different way on each one. `--color-border` is the neutral hue at an alpha, so it darkens (light scheme) or lightens (dark scheme) whatever is under it by the same step. Over the page colour it lands where the old solid greys did. More contrast (`prefers-contrast: more`) swaps in solid, stronger borders, and forced colours paints its own. A hairline in a new component uses `border` with the token. For one on a coloured surface, use `border-<role>/NN`, not a new grey.

## 19. Balanced text

The base layer sets `text-wrap: balance` on `h1` to `h6`, so a heading breaks into lines of even length instead of leaving one word alone. It sets `text-wrap: pretty` on `p`, `li`, `dd`, `figcaption` and `blockquote`, so a paragraph does not end on a single word. Nothing to add on a page. Text that must fill its box to the edge (a log line, a code cell) sets `text-wrap: wrap`.

## 20. Optical centering

Some glyphs look off-centre when their box is centred.
- A play triangle in a round button has its weight on the left. Move it right by about 1/12 of the icon box (`translate-x-px` on a 16 px icon, `translate-x-0.5` on 24 px).
- A button with a leading icon looks heavy on the icon side. Make the start padding one 4 px step smaller than the end padding (`ps-3 pe-4`).
- A chevron or arrow beside text sits 1 px low at small sizes. Nudge it, don't change the line height.

No check can see this. Zoom to 200% and look.

## 21. Say what is wrong on leaving a field

`Field` checks its input with the browser's own rules when focus leaves it. The rules are `required`, `type="email"`, `minLength`, `maxLength` and `pattern`. It does not show browser bubbles: the forms keep `noValidate`, and the message comes from `errors.field*`. It says nothing while the person types the first time. Once an error is showing, it re-checks on each keystroke and clears the error as soon as the value is fixed. A server error for the field shows until the field is edited. Pass `attempt={state}` so the next submit shows it again, even when the text is the same. A hint ("At least 12 characters") goes in `hint`: it shows muted, is linked with `aria-describedby`, and gives way to an error. The server schema stays the authority. Put the same limits on the field as attributes so the two agree.

## Check a page

```bash
bun run test tests/architecture
bun run bench:a11y && bun run bench:mobile
```

Then, by eye, at 393 px and 1440 px, in light and dark:
- Trace the left edges.
- Tab through every control, and leave a required field empty.
- Select some text.
- Paste the page's URL into a chat app to see the preview.
- Scroll on a real phone to check that nothing jumps when the bar hides.
