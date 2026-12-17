# Polish: the finishing pass before a page ships

David asked for a polish skill from a 17-item list ("Before you publish"), folded in "so we don't miss it", and said to dive in. Eighth skill, after the roadmap's seven.

## Intent

Generated pages pass every rule and still look machine-made: a gradient with a hard band, grey shadows under a blue card, a thin 12 px label, a button label that wraps to two lines. This skill is the last pass over a page, and the template fixes the items it can fix once.

## The 17 items and where each lands

| # | Item | Lands as |
|---|---|---|
| 1 | Fewer alignment lines | Guidance: count left edges; share one gutter |
| 2 | Meta tags + preview image | `src/app/opengraph-image.tsx` in the stack; check `preview-image` |
| 3 | 24 fps or more | Guidance; points to `dashboard-motion` (transform and opacity only) |
| 4 | All shades the same hue | Neutrals move to the accent hue (265) in `theme.css` |
| 5 | Buttons on one line | Base rule: `:where(button, [role="button"])` gets `white-space: nowrap` (zero specificity, a class overrides); guidance to shorten the label instead |
| 6 | Eased gradients | `spotlight` and `shimmer` use eased stops; guidance for new gradients |
| 7 | Slashed zeros in code | Base rule: `code, kbd, pre, samp, .font-mono` get `slashed-zero` |
| 8 | Fade overlaps as a group | Guidance: fade the wrapper, not each overlapping child |
| 9 | Highlights stick out | Base `::selection` and `mark` on the accent |
| 10 | Use my design system | Existing `dashboard-design` rules; pointer only |
| 11 | Keep the focus ring | Existing; guidance: never `outline-none` without a `focus-visible` ring; check `focus-ring` |
| 12 | Nothing scrolls sideways | Existing `bench:mobile`; pointer only |
| 13 | No thin small text | Check `thin-text`: `font-thin`, `font-extralight`, `font-light` fail |
| 14 | Urgency in words | Guidance: status colour always with a word ("Overdue", "Failed") |
| 15 | Full screens in svh | Page frames use `svh` (stable as the URL bar moves); overlays pinned to the visible area keep `dvh`. `viewport-units` accepts both |
| 16 | Tint shadows on colour | Shadow colour takes the neutral hue instead of black; `surface-N` reads `--shadow-tint`, set by `tint-shadow-<role>` |
| 17 | Hang the quote marks | Base `hanging-punctuation: first` on `blockquote`; utility `hang-quote` (negative indent) for other browsers |

## Non-goals

A visual regression bench; checks that need a renderer (alignment, fps, gradient banding).

## Approaches

- **Guidance skill plus template fixes plus three cheap checks (picked, Claude's call after David said "dive in").** Fix once in the template what can be fixed once; check what a regex can see; teach the rest.
- Checklist only. Rejected: items 4, 7, 9, 15, 16, 17 are one-line template fixes; leaving them as advice means every app repeats them.
- A rule per item. Rejected: half the items need a renderer.

## Constraints

House rules as every phase: arrow functions, headers, JSDoc, no markup tests, no new dependency (`next/og` ships with Next). Four apps green, pg build, d1 OpenNext build (the preview image must build on Workers), bench a11y and mobile.

## Left to the builder

Exact eased stops, shadow tint values, preview image layout.

## Review (2026-12-17)

Built as planned. David said to dive in, so there was no builder check; the calls above are Claude's.

Fixed after review. Each rule fix has a test that failed first; each style fix was checked in compiled CSS or a build:
- **Tinted shadows:** `shadow-accent/30` could not tint the `surface-N` shadows. They now draw from `--shadow-tint`, which `tint-shadow-<role>` sets, and each layer keeps its own strength. Checked in the compiled CSS.
- **`focus-ring`:**
  - It now needs a focus ring, outline, border or shadow: `focus:z-50` and `focus:outline-none` no longer count.
  - It flags `outline-hidden`.
  - It finds a replacement on the lines around a multi-line `cn()` call.
- **`thin-text`:** it also checks stylesheets for `font-weight` 100 to 300.
- **`preview-image`:** it also accepts `.jsx`, `.js`, `.jpeg` and `.gif`.
- **Quote marks:** `hang-quote` applies only where `hanging-punctuation` is missing, so Safari never hangs a mark twice.
- **Content buttons:** they may add `whitespace-normal`.
- **`APP_URL`:** it must be set at build time. The claim that a page without `metadataBase` gets no preview is corrected: Next falls back to localhost.
- **Preview image font:** it drops `fontWeight` and documents the built-in font.
- **Palette inputs:** they use an inset ring, not a faint border change.
- **In-page scroll boxes and the offline page:** they use `svh`.
- **Skill text:** the shimmer exception and the eased stops are described correctly.

No deferred minors.
