/**
 * @file reset-password-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Choose a new password from a reset link. Works before JavaScript loads.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { resetPasswordAction } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { PASSWORD_MIN } from "@/constants/auth";

/** The new-password form. `token` comes from the reset link. */
export const ResetPasswordForm = ({ token }: { token: string }) => {
  const t = useTranslations("auth");
  const [state, submit] = useActionState(resetPasswordAction, {});
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Input type="hidden" name="token" value={token} />
      <Field
        name="newPassword"
        label={t("form.newPassword")}
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        attempt={state}
        error={state.fields?.newPassword}
        hint={t("form.passwordHint", { min: PASSWORD_MIN })}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("form.saving")}>{t("form.setPassword")}</SubmitButton>
    </form>
  );
};
