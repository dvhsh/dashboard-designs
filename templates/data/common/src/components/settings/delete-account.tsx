/**
 * @file delete-account.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Delete account: a danger button, then a dialog that wants the typed word and, for password accounts, the password.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { deleteAccountAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { DangerDialog } from "@/components/shared/danger-dialog";
import { Press } from "@/components/shared/motion/press";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";
import { DELETE_WORD } from "@/lib/account/delete-word";

/** The button and its dialog. `hasPassword`: ask for the password too. */
export const DeleteAccount = ({ hasPassword }: { hasPassword: boolean }) => {
  const t = useTranslations("settings.account");
  const text = useText();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");

  const run = async () => {
    const form = new FormData();
    form.append("confirm", DELETE_WORD);
    if (hasPassword) form.append("password", password);
    const state = await deleteAccountAction(form);
    if (!state.ok)
      throw new Error(
        text(state.error ?? state.fields?.password ?? state.fields?.confirm ?? "errors.INTERNAL"),
      );
    window.location.assign("/sign-in");
  };

  return (
    <>
      <Press
        className="concentric border-danger text-danger self-start border px-3 py-1"
        onClick={() => setOpen(true)}
      >
        {t("delete")}
      </Press>
      <DangerDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("deleteTitle")}
        body={
          <div className="flex flex-col gap-3">
            <p>{t("deleteBody")}</p>
            {hasPassword ? (
              <div className="flex flex-col gap-1">
                <Label htmlFor="delete-password">{t("password")}</Label>
                <Input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            ) : null}
          </div>
        }
        confirmLabel={t("delete")}
        confirmText={DELETE_WORD}
        onConfirm={run}
        successMessage={t("deleted")}
      />
    </>
  );
};
