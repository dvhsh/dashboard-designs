# Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** An in-app inbox with a polled bell, per-kind email preferences, and `notify()` for features. The first event is invite acceptance.

**Spec:** `docs/superpowers/specs/2026-12-17-notifications-design.md`. Paths are under `templates/data/common/` unless they start with `templates/stack/`.

## Global Constraints

- The kinds are `invite` and `system`, and both default to email on.
- Each person keeps 200 notifications.
- The bell polls every 60,000 ms.
- Every inbox function is scoped to the caller.
- No dependency, and house rules apply.

## Review Focus

1. `markRead` with another person's ids changes nothing (Task 2).
2. Two `notify` calls racing past the 200 limit never remove a newer notification instead of the oldest (Task 1).
3. A deleted user's notifications don't break the bell, which answers 0 (Task 2).
4. A notification text key with values containing `&` or `=` comes back intact (Task 1).
5. Email that fails does not fail `notify` (Task 1).

---

### Task 1: Collections, constants, `notify`
- Write the `notify.db.test.ts` cases from the spec, plus Review Focus 2, 4 and 5.

### Task 2: Inbox, routes, invite event
- Write the `inbox.db.test.ts` cases, plus the invite test and Review Focus 1 and 3.

### Task 3: UI: bell and shell slot, page, prefs form, test notification, mail
- Bell component test.
- The stack `AppShell` gains a `status` slot.
- Mail template, plus the sample.

### Task 4: Docs and gate
- A new `dashboard-notifications` skill.
- The CHANGELOG, README, folder map and roadmap.
- The full gate.
