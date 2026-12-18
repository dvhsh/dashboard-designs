/**
 * @file create-workspace-dialog.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The New workspace dialog the switcher opens: a name field, Cancel and Create.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useId } from "react";
import { createWorkspaceAction } from "@/app/[locale]/(dashboard)/workspaces/actions";
import { Press } from "@/components/shared/motion/press";
import { SubmitButton } from "@/components/shared/submit-button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";

/**
 * The create form, in a dialog with Cancel. Success reloads the page, so every page reads the new workspace.
 * @param props.open Whether it shows.
 * @param props.onClose Called on Cancel, Escape or a backdrop click.
 */
export const CreateWorkspaceDialog = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) => {
  const t = useTranslations("workspaces");
  const text = useText();
  const id = useId();
  const [state, create] = useActionState(createWorkspaceAction, {});
  useEffect(() => {
    if (state.ok) window.location.reload();
  }, [state]);
  return (
    <Dialog open={open} onClose={onClose} title={t("new")}>
      <form action={create} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-name`}>{t("newName")}</Label>
          <Input id={`${id}-name`} name="name" required maxLength={60} autoFocus />
        </div>
        {state.error ? (
          <p role="alert" className="text-danger text-sm">
            {text(state.error)}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Press className="concentric bg-secondary px-4 py-2 text-sm" onClick={onClose}>
            {t("cancel")}
          </Press>
          <SubmitButton pendingLabel={t("creating")}>{t("create")}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
};
