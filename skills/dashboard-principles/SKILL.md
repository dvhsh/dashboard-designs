---
name: dashboard-principles
description: Use when applying UI psychology principles in a dashboard-designs app - law of closure, the Zeigarnik effect, empty states, banner blindness, visual hierarchy - when adding a horizontal card row, a first-run or onboarding setup checklist, an empty, no-matches, cleared or error state, a warning or error notice, or deciding which action on a page is primary, or when one-primary or banner-blindness fails. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages, dashboard-email, dashboard-auth-methods, dashboard-a11y, dashboard-mdx and dashboard-i18n. Triggers on "closure", "zeigarnik", "empty state", "banner blindness", "visual hierarchy", "onboarding checklist", "setup checklist", "inline notice", "one primary button", "ux laws", "ui principles".
---

# Dashboard principles

Each principle ships as a component, an arch rule, or both. Where neither fits, it is a short rule here. Later lists of principles add sections to this file.

| Principle | Shipped | Enforced |
|---|---|---|
| Closure | `ScrollPeek` | none |
| Zeigarnik | `SetupChecklist`, `GET /api/setup-steps` | none |
| Empty states | `EmptyMessage` kinds | the type: each kind requires its way out |
| Banner blindness | `InlineNotice` | `banner-blindness` |
| Visual hierarchy | none | `one-primary` |

All of them are demoed in the Principles section of `/motion` (behind `MOTION_GALLERY=true`).

## 1. Closure

The eye completes a shape that is cut off. A row whose last visible card is cut at the edge says "there is more", with no arrow needed.

- **Shipped:** `src/components/shared/scroll-peek.tsx`.
  - `<ScrollPeek label="Projects">{cards}</ScrollPeek>` makes a horizontal, snapping row. Each item is 5/6 wide on phones and 2/5 from `md`, so the next item peeks in.
  - Only an edge with more content fades (`data-fade-start`, `data-fade-end`).
  - The region is focusable and named, so arrow keys scroll it. It does not smooth-scroll under reduced motion.
- **Also:**
  - Skeletons take the real shape (`TableSkeleton`, `CardSkeleton`; see `dashboard-design`).
  - Group with space before you reach for borders.
- **Never:**
  - A cut-off row of one item.
  - A peek used to hide the only action.

## 2. Zeigarnik effect

People remember unfinished tasks. Show what is left as "N of M done", open steps first, so finishing feels close.

- **Shipped:** `src/components/shared/setup-checklist.tsx`, which `SetupSection` feeds on `/overview`. The browser reads the steps from `GET /api/setup-steps` (`src/lib/setup/load.ts`) after the page loads, so the page never waits on them. The bench blocks that route: its placeholder session cannot answer it.
  - A step is `{ id, label, href, done }`. **`done` comes from the data** (the invite exists, a passkey or two-factor is on), never from a stored tick, so it cannot lie.
  - Data apps ship two steps:
    - "Invite a teammate", for admins only.
    - "Secure your account", only when passkeys or TOTP are on.
  - Add a step in `stepsFor()`, with a db test.
  - The stack tier has no accounts: `SETUP_STEPS_URL` is `null` in `src/lib/setup/steps.ts`, so there is no request and no checklist.
  - When every step is done it says "All set" for that visit only, then stays hidden. **Hide** is kept per browser in `localStorage`; when storage is blocked, it holds for the visit.
- **Also:**
  - Multi-step flows show "Step N of M".
  - An unfinished draft says so where the user left it.
- **Never:**
  - Fake progress, such as a step that starts done to make the bar look further along.
  - A checklist that cannot be hidden.
  - Nagging with toasts or emails about it.

## 3. Empty states

An empty place says why it is empty and what to do next.

| `kind` | Use | Requires | Renders |
|---|---|---|---|
| `"none"` (default) | Nothing to do, e.g. a chart with no points | none | title, body |
| `"first-run"` | Nothing exists yet | `action` | the action |
| `"no-matches"` | Filters match nothing | `onClear` | **Clear filters** |
| `"cleared"` | The user finished everything | none | "All done" tone, no action |
| `"error"` | Loading failed | `onRetry` | **Try again** |

- `DataTable` already requires `empty`, and its no-matches state uses `kind="no-matches"`.
- **Never:**
  - A blank region.
  - A first-run message without the action that fills it.
  - An error message with no way to retry.

## 4. Banner blindness

People skip anything shaped like a banner, at the top of the page or across its full width. Put the notice beside the thing it is about.

- **Shipped:** `src/components/shared/inline-notice.tsx`, `<InlineNotice tone="info|warning|danger" title="…" action={…} />`.
  - **Danger cannot be dismissed**; `onDismiss` is ignored for it.
  - Pass `live` when the notice appears after the page loaded. It then announces through `announce()`, assertively for danger.
  - A notice present on first paint is read where it sits.
  - A `live` notice announces again when its `title` changes: change the title only when the news changes.
- **Enforced:** `banner-blindness` fails `role="alert"` or `<InlineNotice tone="danger">` written directly in a `layout.tsx` or `page.tsx`. Place it inside the section it is about, as its own component.
- **Also:** toasts report results ("Saved"). Warnings that need action are inline notices.
- **Never:** a site-wide strip for something one control causes.

## 5. Visual hierarchy

One thing leads. When everything is bold, nothing is.

- **Enforced:** `one-primary` fails a `page.tsx` with more than one primary-styled action, meaning more than one `className` string (`"…"`, `{"…"}` or a template literal) holding both `bg-accent` and `text-accent-fg`. Variants such as `hover:bg-accent` do not count, and neither do class lists built with `cn()`. Tints such as `bg-accent/20` do not count. Components in their own files (forms, dialogs) count on their own.
- **Also:**
  - One KPI leads the overview, larger than the rest.
  - Use type scale steps from `dashboard-design`, not ad hoc sizes.
  - Secondary actions take a border or none.
- **Never:** two accent buttons side by side. Pick one.

## Check

```bash
bun run test tests/architecture tests/components/shared tests/lib/setup tests/bench
```
