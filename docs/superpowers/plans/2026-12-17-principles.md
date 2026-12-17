# Principles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the first five UI principles: closure, Zeigarnik, empty states, banner blindness and visual hierarchy. Each one becomes a component, an arch rule or guidance, under a new `dashboard-principles` skill.

**Architecture:**
- **Components:**
  - `ScrollPeek`, `SetupChecklist` and `InlineNotice` live in `templates/stack/src/components/shared/`.
  - `EmptyMessage` gains a `kind` union.
  - Setup steps come from `src/lib/setup/steps.ts`. The stack version returns `[]`, and `templates/data/common` overrides it with real queries.
- **Rules:** two new arch rules, in `tests/architecture/rules/principles.ts`.
- **Gallery:** the components show up in a Principles section on `/motion`.

**Tech Stack:** Next 16, React 19, Tailwind 4, Vitest, motion (only inside `shared/motion/`).

**Spec:** `docs/superpowers/specs/2026-12-17-principles-design.md`

## Global Constraints

- Arrow functions only.
- Every file has a header (`@file @author {{owner}} @created {{created}} @description @whererun`) and JSDoc on exports.
- Tests mirror `src/`. No markup tests and no BS tests.
- Template component tests use `render`, `act` and `stubMedia` from `tests/_helpers/render`. Never `@testing-library`.
- No new dependencies. No literal timing numbers outside `src/constants/motion.ts`.
- Announcements go through `announce()` only (the `live-regions` rule).
- No em or en dash in UI strings (the `no-dashes` rule).
- Gates:
  - The four apps green (run `t.sh`/`gate.sh` one at a time).
  - pg build and d1 OpenNext build.
  - a11y and mobile benches on `/motion` and `/overview`.
  - Plugin `bun run check`.

## Plan rulings against the spec

- **No `empty-states` arch rule.** `DataTable` already types `empty: ReactNode` as required, so the compiler is that rule. `EmptyMessage` becomes a discriminated union instead:
  - `first-run` requires `action`.
  - `error` requires `onRetry`.
  - `no-matches` requires `onClear`.

  `tsc` enforces this.
  Cost if wrong: one small rule added later.
- **`SetupChecklist` on `/overview` renders nothing in the stack tier,** because the stack has no accounts or database. The data tier fills in the steps.

## Review Focus

1. **Every step is already done on first load:** the checklist must not flash, and must show the completed state only once (the stored dismissal). Test in Task 2.
2. **`localStorage` throws (Safari private mode):** the checklist still renders and Hide still hides for the session. Test in Task 2.
3. **`ScrollPeek` with fewer items than fit:** no fade on either edge and no peek, and it stays keyboard reachable. Test in Task 1.
4. **`one-primary` false positives:** `bg-accent/20` or `bg-accent-fg` must not count. Only the exact `bg-accent text-accent-fg` pair counts, in either order. Test in Task 4.
5. **`InlineNotice tone="danger"` with an `onDismiss` passed:** no dismiss button renders. Test in Task 3.

---

### Task 1: ScrollPeek (closure)

**Files:**
- Create: `templates/stack/src/components/shared/scroll-peek.tsx`
- Test: `templates/stack/tests/components/shared/scroll-peek.test.tsx`

**Interfaces:** Produces `ScrollPeek({ label: string; children: ReactNode[] })`. It renders `<section aria-label={label} tabIndex={0}>` with snap children, plus `data-fade-start` and `data-fade-end` booleans on the root.

- [ ] Write the tests:
  - `fades only the end at scroll 0 when content overflows`: stub `scrollWidth=1000`, `clientWidth=400` and `scrollLeft=0`, dispatch `scroll`, and expect `data-fade-start="false"` and `data-fade-end="true"`.
  - `fades only the start at the far end`: `scrollLeft=600`.
  - `no fade when content fits`: `scrollWidth=400`.
  - `smooth scroll off under reduced motion`: with `stubMedia(reduce)`, the root does not have the class `scroll-smooth`.
- [ ] Run `t.sh "" tests/components/shared/scroll-peek.test.tsx e2e-pg:postgres:coolify`. Expect it to FAIL because the module is missing.
- [ ] Implement it:
  - Use a `useState` pair updated by a `scroll` listener plus a `ResizeObserver` (guard for jsdom).
  - Mask the faded edges with a `mask-image` linear-gradient class.
  - Give children `snap-start shrink-0 basis-5/6 md:basis-2/5`. Those are scale classes only, with no arbitrary values.
- [ ] Run the tests again. Expect PASS.
- [ ] Commit `feat(principles): ScrollPeek`.

### Task 2: SetupChecklist + setup steps (Zeigarnik)

**Files:**
- Create: `templates/stack/src/components/shared/setup-checklist.tsx`, `templates/stack/src/lib/setup/steps.ts`
- Create: `templates/data/common/src/lib/setup/steps.ts` (the override)
- Modify: `templates/stack/src/app/(dashboard)/overview/page.tsx`: render `<SetupChecklist steps={await setupSteps()} />` under the heading, inside `Suspense` with no fallback.
- Test:
  - `templates/stack/tests/components/shared/setup-checklist.test.tsx`
  - `templates/stack/tests/lib/setup/steps.test.ts`
  - `templates/data/common/tests/lib/setup/steps.db.test.ts`

**Interfaces:**
- Produces `type SetupStep = { id: string; label: string; href: Route; done: boolean }`.
- Produces `setupSteps(): Promise<SetupStep[]>`.
- Produces `SetupChecklist({ steps: SetupStep[]; storageKey?: string })`. The default `storageKey` is `"setup-hidden"`.
- Consumes `ProgressBar({ value, max, label })` from `shared/motion/progress-bar`.

- [ ] Write the tests:
  - `renders nothing for no steps`.
  - `shows "2 of 3 done" and open steps first`: the order of the `li` text puts open before done.
  - `progress bar value equals done count`: `aria-valuenow="2"`, `aria-valuemax="3"`.
  - `all done shows "All set" once then hides after Hide`: click Hide, and `localStorage["setup-hidden"]==="1"`. Remount and it renders nothing.
  - `hidden key set renders nothing even with open steps`.
  - `storage throwing still hides for the session` (Review Focus 2): stub `localStorage.setItem` to throw, click Hide, and the region is gone.
  - Stack `setupSteps returns []`.
  - db test, `steps reflect data`:
    - With no invites, `invite` is `done:false`.
    - After inserting an invite, it is `done:true`.
    - The `security` step is present only when `SIGN_IN.passkey || SIGN_IN.totp`, and is done when the actor has a passkey or `twoFactorEnabled`.
- [ ] Run them. Expect FAIL.
- [ ] Implement it:
  - The checklist is a `"use client"` component.
  - It reads storage in `useEffect` (so it renders nothing until mounted, which avoids a hydration flash) inside a try/catch.
  - The region is `<section aria-labelledby>` with the heading "Get set up".
  - Each step is a link through `PrefetchLink`.
  - The data override:
    - It uses `requirePageUser()` for the actor.
    - It uses `getDb()` with `invites.findMany({ limit: 1 })` for invite.
    - It uses `listPasskeys` or `twoFactorEnabled` for security.
    - Its labels are "Invite a teammate" (`/settings`) and "Secure your account" (`/settings/security`).
- [ ] Run the tests. Expect PASS.
- [ ] Commit `feat(principles): SetupChecklist on overview`.

### Task 3: EmptyMessage kinds + InlineNotice (empty states, banner blindness)

**Files:**
- Modify: `templates/stack/src/components/shared/empty-message.tsx`, `data-table.tsx` (no-matches passes `onClear` from its URL clear), and `charts/chart-figure.tsx` (keeps the default `kind: "none"`; its "No data yet" needs no action).
- Create: `templates/stack/src/components/shared/inline-notice.tsx`
- Test:
  - `templates/stack/tests/components/shared/empty-message.test.tsx`
  - `templates/stack/tests/components/shared/inline-notice.test.tsx`

**Interfaces:**
- Produces this type:

  ```ts
  type EmptyMessageProps =
    | { kind?: "none" | "cleared"; title: ReactNode; body?: ReactNode }
    | { kind: "first-run"; title: ReactNode; body?: ReactNode; action: ReactNode }
    | { kind: "no-matches"; title: ReactNode; body?: ReactNode; onClear: () => void }
    | { kind: "error"; title: ReactNode; body?: ReactNode; onRetry: () => void };
  ```

  - `no-matches` renders a "Clear filters" button.
  - `error` renders "Try again".
  - Every current caller (`action` without a kind) moves to `kind="first-run"`.
- Produces `InlineNotice({ tone: "info"|"warning"|"danger"; title: ReactNode; children?: ReactNode; action?: ReactNode; onDismiss?: () => void })`.
  - It renders `role="status"` for `info` and `warning`, and `role="alert"` for `danger`.
  - It calls `announce(title)` when it mounts after hydration.

- [ ] Write the tests:
  - `no-matches Clear filters calls onClear`.
  - `error Try again calls onRetry`.
  - `danger ignores onDismiss` (Review Focus 5).
  - `info dismiss calls onDismiss`.
  - `announces title on mount`: spy on `announce`.
- [ ] Run them. Expect FAIL.
- [ ] Implement it, update the callers, and run `tsc` through the gate.
- [ ] Run the tests. Expect PASS.
- [ ] Commit `feat(principles): empty kinds and InlineNotice`.

### Task 4: Rules `one-primary` and `banner-blindness`

**Files:**
- Create: `templates/stack/tests/architecture/rules/principles.ts`
- Modify: `templates/stack/tests/architecture/architecture.test.ts` (register both)
- Test: plugin `tests/rules/principles.test.ts`, with fixtures in the style of `tests/rules/motion-expressive.test.ts`

**Interfaces:**
- Produces `checkOnePrimary(root): Violation[]`.
  - It scans `src/**/page.tsx`.
  - It counts class strings containing both the `bg-accent` and `text-accent-fg` tokens as whole words (`(?<![\w/-])bg-accent(?![\w/-])`).
  - More than 1 is a violation (`one-primary`).
- Produces `checkBannerBlindness(root): Violation[]`.
  - It scans `src/app/**/layout.tsx` and `page.tsx`.
  - It flags `role="alert"` and `<InlineNotice` with `tone="danger"` written directly in the file (`banner-blindness`): "put the notice beside what it is about".

- [ ] Write the plugin tests:
  - `two primary pairs on a page fail`.
  - `bg-accent/20 and bg-accent-fg do not count` (Review Focus 4).
  - `reversed order counts`.
  - `primary in a component file is not counted`.
  - `role alert in layout fails`.
  - `danger InlineNotice in page fails`.
  - `warning InlineNotice in page passes`.
- [ ] Run `bun run test tests/rules/principles.test.ts`. Expect FAIL.
- [ ] Implement it, register it, and run the stack arch test. Fix any real hits in the templates, and log each fix as a ruling.
- [ ] Run the tests. Expect PASS.
- [ ] Commit `feat(principles): one-primary and banner-blindness rules`.

### Task 5: Gallery section, skill, docs

**Files:**
- Create: `templates/stack/src/components/motion-gallery/principle-demos.tsx`
- Modify:
  - `templates/stack/src/app/(dashboard)/motion/page.tsx` (add a "Principles" section)
  - `entries.ts`: add `section: "principles"` to `GallerySection`, and entries for `ScrollPeek`, `SetupChecklist`, `InlineNotice` and `EmptyMessage`. The entries test only covers `shared/motion/`, so these are extras. Keep `file` relative to `shared/` and widen the type doc.
- Create: `skills/dashboard-principles/SKILL.md`
  - Frontmatter description with triggers: "closure", "zeigarnik", "empty state", "banner blindness", "visual hierarchy", "onboarding checklist", "setup checklist", "inline notice", "one primary button", "ux laws", "ui principles".
  - Sections 1 to 5 in this format: rule, shipped, enforced, never.
  - A `Check` block.
- Modify: `references/folder-map.md`, `README.md`, `CHANGELOG.md`, and the stage-3 sibling lists in the other skills' descriptions where they enumerate siblings.
- Test: existing `tests/components/motion-gallery/entries.test.tsx` (it must still pass). Plugin `bun run check` validates the skill frontmatter.

- [ ] Write the demos and the page section, update the entries, and write the skill and docs.
- [ ] Run `bun run check` (plugin) and the entries test. Expect PASS.
- [ ] Commit `docs(principles): dashboard-principles skill and gallery section`.

### Task 6: Full gate

- [ ] Run `gate.sh` for pg, mongo, pgcf and d1, one at a time (mongo and d1 with `MONGOMS_DOWNLOAD_DIR=$S/mongobin`).
- [ ] Run the pg build and the d1 OpenNext build with the dummy env.
- [ ] Run the a11y and mobile benches.
- [ ] Record the results in the ledger, then do the final review.
