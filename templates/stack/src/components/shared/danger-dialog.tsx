/**
 * @file danger-dialog.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Confirm for large actions that cannot be undone. Cancel has first focus; with confirmText the user types it before Confirm unlocks. Confirm runs once in a transition; a failure stays open and says why; success closes and toasts.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useId, useRef, useState, useTransition } from "react";
import { Press } from "@/components/shared/motion/press";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";
import { toast } from "@/lib/feedback/toast-store";

/**
 * Danger confirm.
 * @param props.confirmLabel Text of the confirm button ("Delete account").
 * @param props.confirmText When set, the exact text the user must type first.
 * @param props.onConfirm Does the work; a rejection keeps the dialog open with its message.
 * @param props.successMessage Toast shown after success.
 */
export const DangerDialog = ({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  confirmText,
  onConfirm,
  successMessage,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  body: ReactNode;
  confirmLabel: string;
  confirmText?: string;
  onConfirm: () => unknown;
  successMessage?: string;
}) => {
  const t = useTranslations("common");
  const text = useText();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const inputId = useId();
  const locked = confirmText !== undefined && typed !== confirmText;

  // A destructive dialog starts on Cancel, so Enter never confirms by accident.
  useEffect(() => {
    if (open) cancel.current?.focus();
  }, [open]);

  // While the action runs, nothing closes the dialog: its outcome must be seen.
  const close = () => {
    if (busy.current) return;
    setTyped("");
    setError(null);
    onClose();
  };

  const confirm = () => {
    if (busy.current || locked) return;
    busy.current = true;
    setError(null);
    startTransition(async () => {
      try {
        await onConfirm();
        busy.current = false;
        close();
        if (successMessage) toast(successMessage, { kind: "success" });
      } catch (e) {
        setError(e instanceof Error ? text(e.message) : text("errors.INTERNAL"));
      } finally {
        busy.current = false;
      }
    });
  };

  return (
    <Dialog open={open} onClose={close} title={title} description={body}>
      {confirmText !== undefined && (
        <div className="flex flex-col gap-2">
          <Label htmlFor={inputId}>
            {t.rich("typeToConfirm", {
              text: confirmText,
              code: (chunks) => <span className="text-fg font-mono">{chunks}</span>,
            })}
          </Label>
          <Input
            id={inputId}
            value={typed}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Press
          ref={cancel}
          className="concentric bg-secondary px-4 py-2 text-sm disabled:opacity-50"
          disabled={pending}
          onClick={close}
        >
          {t("cancel")}
        </Press>
        <Press
          className="concentric bg-danger text-danger-fg px-4 py-2 text-sm disabled:opacity-50"
          disabled={locked || pending}
          aria-busy={pending}
          onClick={confirm}
        >
          {confirmLabel}
        </Press>
      </div>
    </Dialog>
  );
};
