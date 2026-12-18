/**
 * @file password-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Change the password; other sessions are signed out.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { changePasswordAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { PASSWORD_MIN } from "@/constants/auth";
import { announce } from "@/lib/feedback/announce";

/** Current and new password. The form clears after a change. */
export const PasswordForm = () => {
  const t = useTranslations("settings");
  const tr = useTranslations();
  const [state, submit] = useActionState(changePasswordAction, {});
  useEffect(() => {
    if (state.ok) announce("Password changed. Other devices are signed out.");
  }, [state]);
  return (
    <form action={submit} className="flex flex-col gap-3" noValidate>
      <Field
        name="currentPassword"
        label={t("password.current")}
        type="password"
        autoComplete="current-password"
        required
        attempt={state}
        error={state.fields?.currentPassword}
      />
      <Field
        name="newPassword"
        label={t("password.new")}
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        attempt={state}
        error={state.fields?.newPassword}
        hint={tr("auth.form.passwordHint", { min: PASSWORD_MIN })}
      />
      <FormError message={state.error} />
      <div className="flex items-center gap-3">
        <SubmitButton pendingLabel={t("password.changing")}>{t("password.change")}</SubmitButton>
        {state.ok ? <p className="text-muted-fg text-sm">{t("password.changed")}</p> : null}
      </div>
    </form>
  );
};
