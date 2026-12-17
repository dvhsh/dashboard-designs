# Accessibility Conformance Report

WCAG 2.2 edition, in the shape of VPAT 2.5 INT. The app owner fills in the details, runs the
checks, and signs. A row says **Supports** only when a proof backs it:

- `bench:<id>` is a `bun run bench:a11y` check (see `bench/a11y/checks.ts`).
- `rule:<id>` is an architecture rule (see `tests/architecture/rules/a11y.ts`).
- `manual:<id>` is a step in [manual.md](./manual.md).

Pages the bench cannot load (`BENCH_SKIP` in `bench/lib/routes.ts`) rely on their manual step.

| Field | Value |
| --- | --- |
| Product | {{name}} |
| Version | |
| Report date | |
| Evaluation methods | bench:a11y (axe-core, keyboard walk, forced colors, reflow, text resize, text spacing, target size), architecture rules, manual pass with VoiceOver and NVDA |
| Last manual pass | |
| Contact | A11Y_CONTACT |

Conformance terms: Supports, Partially Supports, Does Not Support, Not Applicable.

## WCAG 2.2 Level A and AA

| Criterion | Level | Conformance | Proof | Remarks |
| --- | --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | Supports | bench:axe, rule:chart-alternative, manual:sr-overview | Images use Img with alt; charts carry a summary and a data table. |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | Not Applicable | manual:media | No media in the template. |
| 1.2.2 Captions (Prerecorded) | A | Not Applicable | manual:media | No media in the template. |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | Not Applicable | manual:media | No media in the template. |
| 1.2.4 Captions (Live) | AA | Not Applicable | manual:media | No media in the template. |
| 1.2.5 Audio Description (Prerecorded) | AA | Not Applicable | manual:media | No media in the template. |
| 1.3.1 Info and Relationships | A | Supports | bench:axe, bench:headings, manual:sr-records | Landmarks, headings, labelled fields, table headers. |
| 1.3.2 Meaningful Sequence | A | Supports | bench:keyboard, manual:sr-overview | DOM order is reading order. |
| 1.3.3 Sensory Characteristics | A | Supports | manual:content |  |
| 1.3.4 Orientation | AA | Supports | manual:orientation | No orientation lock. |
| 1.3.5 Identify Input Purpose | AA | Supports | bench:axe, rule:accessible-auth, manual:sr-sign-in | autocomplete tokens on personal fields. |
| 1.4.1 Use of Color | A | Supports | bench:axe, manual:content | Chart series differ by dash as well as colour. |
| 1.4.2 Audio Control | A | Not Applicable | manual:media | No audio. |
| 1.4.3 Contrast (Minimum) | AA | Supports | bench:axe | Both themes, both motion settings. |
| 1.4.4 Resize Text | AA | Supports | bench:text-resize | 200% root text, nothing clipped. |
| 1.4.5 Images of Text | AA | Supports | manual:content | No images of text. |
| 1.4.10 Reflow | AA | Supports | bench:reflow, manual:sr-records | 320 px wide; tables scroll in their own box. |
| 1.4.11 Non-text Contrast | AA | Supports | bench:forced-colors, manual:contrast | The bench proves the focus outline survives forced colors; contrast of borders and outlines is checked by hand. |
| 1.4.12 Text Spacing | AA | Supports | bench:text-spacing |  |
| 1.4.13 Content on Hover or Focus | AA | Supports | manual:hover |  |
| 2.1.1 Keyboard | A | Supports | bench:keyboard, manual:sr-dialog | Every control reached by Tab; reorder by Alt+Arrow or buttons. |
| 2.1.2 No Keyboard Trap | A | Supports | bench:keyboard, manual:sr-dialog | Dialogs trap focus by design and close with Escape. |
| 2.1.4 Character Key Shortcuts | A | Supports | manual:content | Single-key shortcuts are off in fields and can be turned off. |
| 2.2.1 Timing Adjustable | A | Supports | manual:motion | Toasts pause on hover and focus. |
| 2.2.2 Pause, Stop, Hide | A | Supports | manual:motion |  |
| 2.3.1 Three Flashes or Below Threshold | A | Supports | manual:motion |  |
| 2.4.1 Bypass Blocks | A | Supports | bench:keyboard | Skip link is the first Tab stop. |
| 2.4.2 Page Titled | A | Supports | bench:axe, manual:content |  |
| 2.4.3 Focus Order | A | Supports | bench:keyboard, rule:no-positive-tabindex |  |
| 2.4.4 Link Purpose (In Context) | A | Supports | bench:axe, manual:content |  |
| 2.4.5 Multiple Ways | AA | Supports | manual:consistency | Navigation and the command palette. |
| 2.4.6 Headings and Labels | AA | Supports | bench:headings, manual:content |  |
| 2.4.7 Focus Visible | AA | Supports | bench:keyboard, bench:forced-colors, rule:focus-outline |  |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Supports | bench:keyboard | scroll-padding keeps focus clear of sticky bars. |
| 2.5.1 Pointer Gestures | A | Supports | manual:pointer |  |
| 2.5.2 Pointer Cancellation | A | Supports | manual:pointer |  |
| 2.5.3 Label in Name | A | Supports | bench:axe, manual:pointer |  |
| 2.5.4 Motion Actuation | A | Not Applicable | manual:pointer | No motion-triggered actions. |
| 2.5.7 Dragging Movements | AA | Supports | rule:drag-alternative, manual:pointer |  |
| 2.5.8 Target Size (Minimum) | AA | Supports | bench:target-size | Desktop 24 px; phones 44 px in bench:mobile. |
| 3.1.1 Language of Page | A | Supports | bench:axe |  |
| 3.1.2 Language of Parts | AA | Supports | manual:content |  |
| 3.2.1 On Focus | A | Supports | manual:consistency |  |
| 3.2.2 On Input | A | Supports | manual:consistency |  |
| 3.2.3 Consistent Navigation | AA | Supports | manual:consistency |  |
| 3.2.4 Consistent Identification | AA | Supports | manual:consistency |  |
| 3.2.6 Consistent Help | A | Supports | manual:consistency | The Accessibility link sits in the same footer on every page. |
| 3.3.1 Error Identification | A | Supports | manual:sr-sign-in, manual:content |  |
| 3.3.2 Labels or Instructions | A | Supports | bench:axe, manual:sr-sign-in |  |
| 3.3.3 Error Suggestion | AA | Supports | manual:content |  |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | Supports | manual:sr-dialog | Destructive actions confirm or offer undo. |
| 3.3.7 Redundant Entry | A | Supports | manual:consistency |  |
| 3.3.8 Accessible Authentication (Minimum) | AA | Supports | rule:accessible-auth, manual:sr-sign-in | Paste and password managers work; passkeys and magic links need no memory test. |
| 4.1.1 Parsing | A | Not Applicable | n/a | Removed in WCAG 2.2; always satisfied. |
| 4.1.2 Name, Role, Value | A | Supports | bench:axe, manual:sr-settings |  |
| 4.1.3 Status Messages | AA | Supports | manual:sr-toast, manual:sr-records | Every status goes through announce(). |
