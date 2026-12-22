---
name: dashboard-feedback
description: Use when adding or reviewing how a dashboard-designs app answers an action - a toast, an Undo, a confirm before deleting, a button that shows it is working, or a screen-reader announcement - or when a delete has no way back, an error toast vanishes, a button can be pressed twice, a screen reader hears nothing (or two things at once), or someone reaches for window.confirm. Stage 3 of the dashboard-designs flow. Triggers on "toast", "snackbar", "undo", "confirm", "are you sure", "delete", "destructive", "danger", "dialog", "modal", "aria-live", "announce", "screen reader", "pending", "loading button", "useTransition", "double submit".
---

# Dashboard feedback

Every action answers the user. A button shows it is working and cannot be pressed twice. A result says what happened. A destructive action is undoable, or confirmed in proportion to the damage. A screen reader hears all of it through one announcer. `tests/architecture/rules/feedback.ts` fails the mistakes a static check can see. Never add an allowlist entry for a feedback rule.

| File | Use |
|---|---|
| `src/constants/feedback.ts` | `TOAST_DURATION_MS` (5000, the undo window), `TOAST_LIMIT` (3), `ANNOUNCE_DELAY_MS` (100) |
| `src/lib/feedback/announce.ts` | `announce(message, { assertive?, delayMs?, clearAfterMs? })`: the only way to speak to screen readers |
| `src/components/shared/announcer-region.tsx` | the page's two hidden live regions (polite, assertive); mount once |
| `src/lib/feedback/toast-store.ts` | `toast(message, options)`, `dismiss(id)` |
| `src/components/shared/motion/toaster.tsx`, `toast-item.tsx` | the toast stack; mount once |
| `src/components/shared/use-undo-toast.ts` | `useUndoToast`: delete with an Undo toast |
| `src/components/shared/motion/use-undoable-removal.ts` | the undo window under it, with `pause` and `resume` |
| `src/components/shared/motion/hold-to-confirm.tsx` | `HoldToConfirm` |
| `src/components/ui/dialog.tsx` | `Dialog` on the native `<dialog>` |
| `src/components/shared/danger-dialog.tsx` | `DangerDialog`: confirm, optionally by typing a word |
| `src/components/shared/pending-button.tsx` | `PendingButton`: async action in a transition |
| `src/components/records/` | the sample: row delete with Undo, "Reset sample data" |

## Mount

In `src/app/[locale]/layout.tsx`, inside `<QueryProvider>` after `<ShortcutSheet />`:

```tsx
<AnnouncerRegion />
<Toaster />
```

`AnnouncerRegion` from `@/components/shared/announcer-region`, `Toaster` from `@/components/shared/motion/toaster`. Without the region, `announce` does nothing.

## 1. Which feedback for which action

Go down the ladder only as far as the damage needs:

1. **Reversible** (delete a row, archive, remove a member): do it at once, toast with **Undo**. The default. Never ask first what can be undone.
2. **Cannot be undone, small, frequent** (revoke a token, discard a draft): `HoldToConfirm`.
3. **Cannot be undone, large** (delete an account, wipe data, rotate every key): `DangerDialog` with `confirmText`.

`window.confirm`, `alert` and `prompt` fail `browser-dialogs`: they block the page, ignore the theme and cannot be styled for danger.

## 2. Toasts

```ts
// Text comes from messages (dashboard-i18n): const t = useTranslations("billing");
toast(t("invoiceSent"), { kind: "success" });
toast(t("invoiceFailed"), { kind: "error" });
toast(t("draftSaved"), { action: { label: t("view"), run: () => router.push(href) } });
```

- `info` and `success` close after `TOAST_DURATION_MS`. **Errors stay until dismissed**: a message that vanishes before it is read is lost.
- Timers pause while the stack is hovered or focused, and while the tab is hidden.
- At most `TOAST_LIMIT` show; past it the oldest non-error closes. Errors are never pushed out. An Undo toast pushed out this way closes early and its delete goes through: deleting many rows in a burst keeps Undo only for the last three. Bulk actions want one toast for the batch ("12 invoices deleted", Undo restores all).
- Each toast has a close button; Escape closes the focused toast and focus goes back to where it was, or to `<main>` when that element is gone (a deleted row's button).
- Every toast is announced (errors assertively); messages inside one announce delay are read together. Do not also call `announce` for it.
- Toast what happened, past tense, naming the thing: "Invoice 12 deleted", not "Success!". A failure says what failed: "Couldn't delete Invoice 12".
- Inline beats toast for errors tied to a field or a panel: put them there, as a visible `role="alert"` line.

## 3. Undo

```tsx
const deleteInvoice = useMutation({
  mutationFn: deleteInvoiceRequest,
  onSuccess: (_data, id) => removeFromPages<Invoice>(client, queryKeys.invoicesAll(), (i) => i.id === id),
});
const removal = useUndoToast<Invoice>({
  getId: (i) => i.id,
  getLabel: (i) => `Invoice ${i.number}`,
  onCommit: (i) => deleteInvoice.mutateAsync(i.id),
});
const rows = data.rows.filter((r) => !removal.isPending(r));
<Press aria-label={`Delete Invoice ${r.number}`} onClick={() => removal.remove(r)}>Delete</Press>
```

- The row hides at once; the server is not called until the window closes. Undo puts it back and announces "Restored Invoice 12".
- Hovering or focusing the toast holds the delete, so Undo never vanishes under the pointer.
- Leaving the page commits what is pending. A rejected `onCommit` brings the row back and toasts an error.
- After the delete, `removeFromPages` takes the row out of every cached page and lowers the totals without a refetch (`dashboard-performance`).

The server deletes for real, through `Repo` on every database. Workspace data goes through `scopedRepo` (`dashboard-workspaces`):

```ts
const removed = await (await getDb()).repo(invoices).remove(id); // false: no such row, answer 404
```

Check permission first. Return 204, or 404 for an unknown id. Soft delete (a `deletedAt` field) when the data must be recoverable later; the Undo toast covers only the next few seconds.

## 4. Confirming

```tsx
<DangerDialog
  open={open}
  onClose={() => setOpen(false)}
  title={t("title")}            // "Delete workspace?"
  body={t("body")}              // "Every project, file and member is removed. This cannot be undone."
  confirmLabel={t("confirm")}   // "Delete workspace"
  confirmText={workspace.slug}
  successMessage={t("deleted")} // "Workspace deleted"
  onConfirm={() => deleteWorkspace(workspace.id)}
/>
```

- Cancel has first focus, so Enter never confirms by accident. Escape and a backdrop click cancel; focus returns to the button that opened it. While the action runs nothing closes the dialog, so its outcome is always seen.
- With `confirmText`, Confirm stays disabled until the field matches exactly (case counts). Use the thing's own name, not "DELETE".
- Confirm runs once in a transition and shows it is busy. A failure keeps the dialog open with the reason in a `role="alert"` line; success closes it and toasts.
- The confirm label is the action ("Delete workspace"), never "OK" or "Yes".
- Other modals use `Dialog` from `ui/`. A raw `<dialog>` elsewhere fails the raw-element rule.

## 5. Pending

```tsx
<PendingButton action={() => saveSettings(values)} pendingLabel="Saving">Save</PendingButton>
```

- The action runs in `useTransition`. While it runs the button is disabled and `aria-busy`, and a second press does nothing.
- The spinner appears only after `DURATION.base` (190 ms), so fast actions never flash.
- A rejection becomes an error toast with its message. Success says nothing unless the result is not visible; then toast it.
- Server Actions and form submits: `useActionState` or `useFormStatus` give the same pending flag; keep the same rules.

## 6. Announcing

```ts
useEffect(() => (status ? announce(status) : undefined), [status]);
```

- One polite and one assertive region exist, in `AnnouncerRegion`. `aria-live`, `role="status"` or `role="log"` anywhere else fails `live-regions`: two regions speak over each other. Call `announce`.
- A visible error line beside what failed (a form, a panel, `DangerDialog`) keeps `role="alert"`: it is read when it appears and stays on screen.
- Announce results the eye sees but a screen reader would not: result counts, a reorder ("Moved Billing to position 2 of 5"), "Saved".
- `assertive` is for errors only. A repeated message is read again.
- Returning `announce`'s `clear` from an effect withdraws a stale message when the state moves on.

## Check a page

```bash
bun run test tests/architecture
```

Then delete a row, hover the toast past five seconds, and press Undo. Delete again and let it go. Open a danger dialog with the keyboard: Cancel has focus, Escape closes it, focus returns. Press a pending button twice quickly. With VoiceOver or NVDA on, do each once: every result is spoken once.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
