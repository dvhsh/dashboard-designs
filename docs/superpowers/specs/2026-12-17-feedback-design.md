# Feedback: toasts, undo, announcements, confirms, pending UI

Approved by David 2026-12-17 ("ok good just get to building"). In-house toaster over `sonner` is Claude's call; David: "i like sonner but if you think in house is better thats not a problem really". Third skill of `2026-12-17-skills-roadmap.md`.

## Intent

Every action in a generated dashboard answers the user: a button shows it is working, a result says what happened, a destructive action is either undoable or deliberately confirmed, and a screen reader hears all of it through one live region. Modelled on `cps-sh/dash` (`lib/a11y/announce.ts`, `announcer-region.tsx`, `ui/sonner.tsx` persistent errors, `hooks/shared/use-undoable-action.ts`), built on our motion tokens and existing `HoldToConfirm` and `useUndoableRemoval`.

## Goals

- `skills/dashboard-feedback/SKILL.md`: which feedback fits which action (the destructive-action ladder), how to toast, announce, confirm and show pending work, how to check a page.
- Template code in `templates/stack/src/` for the announcer, the toaster, undo toasts, the danger dialog and pending buttons.
- A sample on `/records`: row delete with an Undo toast, and a typed-confirm danger dialog for "Reset sample data".
- Architecture checks in `tests/architecture/rules/feedback.ts`.

## Non-goals

- Notification centre, toast history, persistence across reloads.
- Server push of toasts (`dashboard-streaming`).
- Bulk selection.
- Optimistic-update framework beyond TanStack Query's own `onMutate`.

## Anti-goals

- More than one polite live region on a page (each widget's own `aria-live` re-announcing).
- An error toast that vanishes before it can be read.
- A toast that disappears while hovered or focused.
- A destructive action with neither undo nor confirm.
- A confirm dialog for something that could have been undone.
- A button that can be pressed twice while its action runs, or gives no sign it is running.
- Focus lost to `<body>` when a dialog or toast closes.

## Approaches

- **In-house toaster on the shared announcer (picked, Claude's call).** ~150 lines: a tiny external store, `toast()`, a stack animated with motion tokens. Toast text goes through `announce`, so the announcer is the one live region. No dependency, tokens apply directly.
- `sonner`. Proven, used by cps and ANPR. Rejected: a dependency against the minimal-deps rule, its own live region competes with the announcer, styling through `classNames` strings fights tokens.
- No toasts, inline feedback only. Rejected: undo needs a surface that outlives the removed row.

## Design

| Part | File | Behaviour |
|---|---|---|
| Limits | `src/constants/feedback.ts` | `TOAST_DURATION_MS = 5000` (equals `UNDO_TIMEOUT_MS`), `TOAST_LIMIT = 3` visible, `ANNOUNCE_DELAY_MS = 100`. |
| Announce | `src/lib/feedback/announce.ts` | Port of cps: `ANNOUNCER_REGION_ID`, `announce(message, { delayMs?, clearAfterMs?, assertive? })` returns `clear`; identical repeat re-announces (trailing space); no-op on server or without region. `assertive` writes to the alert region. |
| Region | `src/components/shared/announcer-region.tsx` | Two hidden regions, mounted once in the root layout: `role="status"` polite and `role="alert"` assertive. |
| Toast store | `src/lib/feedback/toast-store.ts` | Framework-free store: `toast(message, { kind: "info"\|"success"\|"error", action?: { label, run }, duration? })` returns id; `dismiss(id)`; `subscribe`, `getSnapshot` for `useSyncExternalStore`. Errors default to no timeout. Newest first; beyond `TOAST_LIMIT` the oldest non-error closes. Every toast announces its text (errors assertive). |
| Toaster | `src/components/shared/toaster.tsx` | Renders the store as a list (`<ol aria-label="Notifications">`, a landmark-free region, not a live region). Timers pause while any toast is hovered or focused and while the tab is hidden. Close button on each; Escape on a focused toast dismisses it and returns focus to where it came from. Enter/exit with `RISE_OFFSET` and `EASED`, reduced motion fades. |
| Undo | `src/components/shared/use-undo-toast.ts` | Wraps `useUndoableRemoval`: `remove(item, label)` hides the item and shows an info toast "`label` deleted" with **Undo**; Undo restores and announces "Restored"; the toast closes when the removal commits; commit failure leaves the item back and toasts an error. |
| Dialog primitive | `src/components/ui/dialog.tsx` | Native `<dialog>` with `showModal()`: `Dialog { open, onClose, title, description?, children }`. Escape and backdrop click close; focus returns to the opener; `aria-labelledby`/`aria-describedby`. |
| Danger dialog | `src/components/shared/danger-dialog.tsx` | `DangerDialog { open, onClose, title, body, confirmLabel, confirmText?, onConfirm }`. With `confirmText`, the confirm button stays disabled until the field matches exactly. Confirm runs `onConfirm` in a transition; pending state on the button; failure shows an inline `role="alert"` and keeps the dialog open; success closes and toasts. Cancel has initial focus. |
| Pending button | `src/components/shared/pending-button.tsx` | `PendingButton { action: () => Promise<unknown> \| void, children, pendingLabel? }` runs `action` in `useTransition`; while pending: `disabled`, `aria-busy`, spinner after a short delay (no flash under ~190 ms, `DURATION.base`), a second press ignored. Thrown errors toast as errors. |
| Hold to confirm | existing `motion/hold-to-confirm.tsx` | Unchanged; SKILL.md places it in the ladder. |
| Sample | `src/components/records/` | Records table gets a per-row delete via `useUndoToast` (sample data is in memory; DELETE `/api/records/[id]` removes, a reset restores); "Reset sample data" uses `DangerDialog` with `confirmText="reset"`. |

### The destructive-action ladder (SKILL.md)

1. Reversible: do it, toast with **Undo**. Default.
2. Irreversible, small, frequent: `HoldToConfirm`.
3. Irreversible, large (whole account, all data): `DangerDialog` with typed confirmation.

## Checks

- `checkLiveRegions`: `aria-live=` or `role="status"` outside `announcer-region.tsx` fails; use `announce`. A visible inline `role="alert"` error line stays allowed. Existing polite regions (search box, palette, sortable list, field feedback) move to `announce` in the same task that adds the check, so every app stays green; no allowlist entries.
- `checkBrowserDialogs`: `window.confirm(`, `alert(`, `prompt(` fail.
- `checkRawDialogs`: `<dialog` outside `ui/` fails (the raw-element rule may already cover it; extend it if not).
- Unit tests: announce (delay, repeat, clear keeps newer, no region), toast store (limit, error persistence, dismiss, action), toaster timers pause on hover/focus/hidden, undo toast (undo restores, commit closes, failure), danger dialog (typed match, pending, failure stays open, focus return), pending button (double press, delayed spinner, error toast).

## Constraints

- Arrow functions, file headers, JSDoc, tests in `tests/` mirroring `src/`, no tests for markup or styling alone.
- No new dependencies.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, build.
- No Cloudflare deploys.

## Calls made (Claude's)

- Two regions (polite + assertive) count as "one announcer": one component, one API.
- Toaster mounts in the root layout beside the announcer; SKILL.md and `dashboard-stack` show the edit, as with `CommandPalette`.
- jsdom lacks `showModal`; tests stub it on `HTMLDialogElement.prototype`.

## Settled after the builder check (Claude's calls)

- **Sample deletes are in memory**, like the sample data: `deleteRecord(id)` and `resetRecords()` in `records-data.ts`, DELETE `/api/records/[id]`, POST `/api/records/reset`. On Workers each isolate keeps its own copy, so a deleted row can return; the sample says so in a comment. SKILL.md gives the DELETE shapes for Postgres, Mongo and D1, as data-views did for reads. No data-tier code changes.
- **Hovering the Undo toast holds the delete.** `useUndoableRemoval` gains `pause(item)` and `resume(item)` (remaining time kept); the toaster pauses and resumes the removal with its own timer. Its existing tests stay; new ones cover pause.
- **Refresh:** a committed delete invalidates the `["records"]` prefix; reset invalidates it and calls `router.refresh()` (the first page is server-prefetched). No `onMutate`.
- **Live-region check** bans polite regions only; inline `role="alert"` error lines (records, activity, search, palette) stay. The assertive announcer region carries error toasts.

## Left to the builder

Spinner glyph, exact toast width and position (bottom-end on desktop, bottom full-width on phones), check regexes, delete route shape.

## Verification

Plugin check; the four generated apps: typecheck, lint, tests, `next build` (pg) and OpenNext build (d1). One review at the end.

## Review (2026-12-17)

Built as planned, with these changes: `Toaster` and its `ToastItem` live in `src/components/shared/motion/` (only that folder imports `motion/react`, one component per file); no `checkRawDialogs`, because the raw-element rule already covers `<dialog`; `queryKeys.recordsAll()` is the records invalidation prefix; action props are typed `() => unknown`; the restore announcement names the item ("Restored Invoice 12"); a `stubDialog` test helper opens `<dialog>` in jsdom, which refuses focus inside a closed one; the palette's "region exists before open" test went with its own region.

Fixed after review, each with a test that failed first: a toast removed under the pointer or focus no longer leaves the stack paused (a removed node fires no blur or mouseleave), and closing one from its own button hands focus back; Escape falls back to `<main>` when the opener is gone (a deleted row's button); `DangerDialog` cannot be cancelled while its action runs, so its outcome is always seen; a failed commit on unmount is no unhandled rejection; two announcements inside one delay are read together; `live-regions` also catches `role="log"` and `role={"status"}`; `browser-dialogs` ignores a file's own `confirm` and JSX text. SKILL.md states that the toast limit closes the oldest Undo toast early, and that visible `role="alert"` error lines stay allowed. `useHidden` reads `document.hidden` on first render.

No deferred minors.
