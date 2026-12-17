# Principles: UI psychology as components, rules and guidance

David is starting a "UI principles" phase. The first list has five principles: law of closure, Zeigarnik effect, empty states, banner blindness and visual hierarchy. More lists will follow. He wants shipped components and rules where possible, and guidance for the rest.

## Intent

An app built from the plugin applies each principle by default. It applies them through a component that already does the right thing, or through an arch rule that fails the wrong thing. Where neither fits, a short written rule covers it. Later lists land in the same place.

## Goals

- **A new skill, `dashboard-principles` (approach A).** It has one section per principle, and each section covers:
  - the rule in one line;
  - what ships;
  - what the arch test enforces;
  - when not to use it.

  The skill cross-links `dashboard-design`, `dashboard-polish`, `dashboard-feedback` and `dashboard-data-views` instead of repeating them. Later lists add sections here.
- **Closure.**
  - Ship `ScrollPeek` in `src/components/shared/scroll-peek.tsx`. It is a horizontal, scroll-snapping row. Its item width leaves the next item cut off at the edge, so the eye completes the row and knows to scroll. It fades the edge that still has content, and only that edge.
    - It is keyboard scrollable: the region is focusable and named.
    - Under reduced motion, it does not smooth-scroll.
  - Guidance:
    - Skeletons match the real shape (this already exists as `TableSkeleton` and `CardSkeleton`; the skill points to them).
    - Group by space before borders.
- **Zeigarnik.**
  - Ship `SetupChecklist` in `src/components/shared/setup-checklist.tsx`.
    - It takes steps `{ id, label, href, done }`. `done` comes from server state (the thing exists), never a stored tick, so it cannot drift.
    - It shows "N of M done" and a progress bar (`ProgressBar` from motion). The open steps come first, each linking to where it is done.
    - When every step is done, it shows the completed state once, then hides. "Hide" stores the dismissal per browser in `localStorage`.
  - `/overview` adopts it for the first-run steps the template knows: invite someone, add a passkey or two-factor when `SIGN_IN` allows it, and create the first record.
  - Guidance: multi-step flows show "Step N of M". An unfinished draft says so where the user left it.
- **Empty states.**
  - Extend `EmptyMessage` with `kind: "first-run" | "no-matches" | "cleared" | "error"`.
    - First-run names the action.
    - No-matches offers "Clear filters".
    - Cleared ("All done") has no action.
    - Error offers "Try again".
  - Charts get an empty state through the same component. A chart with no points shows it instead of empty axes.
  - Rule `empty-states`: every `DataTable` usage passes `empty`.
- **Banner blindness.**
  - Ship `InlineNotice` in `src/components/shared/inline-notice.tsx`. It renders beside what it is about, has tones `info | warning | danger`, and has a title, a body and an optional action.
    - It is not dismissible when the tone is danger.
    - It announces through `announce()` when it appears after first paint.
  - Rule `banner-blindness`: a file under `src/app/**/layout.tsx` or `page.tsx` may not render a full-width alert-toned element as its first child. Concretely, it fails on `role="alert"` and on `InlineNotice tone="danger"` placed directly in a layout.
  - Guidance:
    - Critical information goes next to the control it affects.
    - Toasts are for results, not for warnings that need action.
- **Visual hierarchy.**
  - Rule `one-primary`: a `page.tsx` and the components it defines in that file hold at most one primary-styled action (the `bg-accent text-accent-fg` pair).
    - There is no `Button` component today, so the class pair is the marker.
    - Dialogs and forms in their own files count on their own.
  - Guidance:
    - One KPI leads the overview.
    - Use type scale steps from `dashboard-design`.
    - Secondary actions are quieter (border or ghost).
- **Gallery.** `/motion` gains a "Principles" section that demos `ScrollPeek`, `SetupChecklist`, the `EmptyMessage` kinds and `InlineNotice`. It stays behind `MOTION_GALLERY`. The route is not renamed.

## Non-goals

- Rewriting existing pages beyond adopting `SetupChecklist` on `/overview` and the empty kinds where `EmptyMessage` is already used.
- A `Button` component. That is a separate decision.
- Analytics on checklist completion.

## Anti-goals

- A checklist tick that can say "done" when the thing does not exist.
- A rule that fires on legitimate code often enough that people disable it.
- Notices that steal focus.
- A dark pattern dressed as Zeigarnik, such as nagging, fake progress or a checklist that cannot be hidden.

## Approaches

- **A. A new `dashboard-principles` skill, with components in their natural folders (picked by David).** One home grows with each list.
- B. Fold each principle into the skill it touches. No new skill, but future lists scatter.
- C. Rules only. Cheapest, but it ships nothing, which goes against "components where possible".

## Constraints

- House rules apply:
  - Arrow functions, file headers and JSDoc.
  - Tests mirror `src/`, with no markup tests and no BS tests.
  - Template tests use `render`, `act` and `stubMedia`, not `@testing-library`.
- No new dependencies.
- The existing rules hold: `motion` imports stay in `shared/motion/` only, and `live-regions` routes announcements through `announce()`.
- Gates:
  - The four apps green.
  - pg build and d1 OpenNext build.
  - The a11y and mobile benches, including `/motion`.
  - Plugin `bun run check`.

## Settled by Claude

- **Checklist `done` comes from server state; only the dismissal is stored, in `localStorage`.** Cost if wrong: a per-user DB flag later.
- **The primary marker is the `bg-accent text-accent-fg` class pair,** because there is no Button component. Cost if wrong: a noisy rule, retuned to a narrower match.
- **`banner-blindness` checks only layouts and pages, and only alert-toned elements.** A broader rule would fire on real inline alerts. Cost if wrong: it misses a banner built in a component file.
- **The `/motion` route keeps its name** and gains a Principles section, so the bench and flag wiring stay. Cost if wrong: a later rename.

## Left to the builder

- Peek width and fade size, using tokens only.
- Checklist step wording.
- Exact AST or regex shape of the three rules, in the style of the existing rules.

## Review (2026-12-17)

Built as planned, with these changes:
- **No `empty-states` rule.** `DataTable` already requires `empty`. `EmptyMessage` is a union instead: each kind requires its way out and refuses the others' props, so a stray `action` does not compile.
- **Setup steps load in the browser** from `GET /api/setup-steps` (data tier, signed-in users only). A server component made `/overview` wait on the session, which hung the bench and its placeholder session. The bench blocks the route like streams (`BLOCKED_ROUTE`). The stack tier has no accounts: `SETUP_STEPS_URL` is `null`, so there is no request.
- **The data tier splits `steps.ts`** (shape and URL, safe in client code) from `load.ts` (`stepsFor` and the route).
- **The invite step is for admins only;** only admins can invite.
- **`InlineNotice` uses no `role`.** A `live` prop announces through `announce()`, assertively for danger.
- **The principle demos are not in `GALLERY_ENTRIES`.** That list is held to `shared/motion/` files. The Principles section renders them directly.
- **Checklist step links get a box** (`inline-flex`), so touch targets reach 44px. The mobile bench found this.

Fixed after review. Each fix has a test that failed first:
- **"All set" shows once.** Finishing stores the dismissal, so the next visit renders nothing.
- **`EmptyMessage` refuses props its kind ignores** (an `@ts-expect-error` test).
- **`one-primary` ignores variant classes** (`hover:bg-accent`) and reads `className={"…"}`.
- **`banner-blindness` catches `tone={"danger"}`, `role={"alert"}`,** and a `tone` that comes after a prop containing `>`.
- **The setup route narrows the actor** instead of casting it. This one has no new test: `auth: "user"` already refuses other actors.
- **`ScrollPeek` draws its focus ring inset.** The edge mask clipped the outline. This one has no test either, because jsdom does not paint.
- **The skill notes that a `live` notice announces again when its title changes.**

Rulings, not fixes:
- **`ScrollPeek` keeps peek widths when items fit.** It is meant for rows that overflow. A row of two belongs in a grid.
- **A failed setup request shows no checklist and logs nothing.** The checklist is optional, and the route's own errors are logged on the server through `defineRoute`.

No deferred minors.
