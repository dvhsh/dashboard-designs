/**
 * @file password-action.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A password-checked two-factor button: regenerate backup codes or turn TOTP off.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { disableTotpAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { BackupCodes } from "@/components/settings/backup-codes";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";

/**
 * One password-checked form. New backup codes show once; a turn-off says so.
 * @param props The action, its button label and its pending label.
 */
export const PasswordAction = ({
  run,
  label,
  pending,
}: {
  run: typeof disableTotpAction;
  label: string;
  pending: string;
}) => {
  const t = useTranslations("settings");
  const [state, submit] = useActionState(run, {});
  return (
    <form action={submit} className="flex flex-col gap-3" noValidate>
      <Field
        name="password"
        label={t("password.label")}
        type="password"
        autoComplete="current-password"
        required
        attempt={state}
        error={state.fields?.password}
      />
      <FormError message={state.error} />
      {state.backupCodes ? <BackupCodes codes={state.backupCodes} /> : null}
      {state.ok && !state.backupCodes ? <p className="text-sm">{t("twoFactor.off")}</p> : null}
      <SubmitButton pendingLabel={pending}>{label}</SubmitButton>
    </form>
  );
};
