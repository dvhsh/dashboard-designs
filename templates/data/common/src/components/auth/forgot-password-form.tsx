/**
 * @file forgot-password-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Ask for a reset link. Works before JavaScript loads; the answer never says whether
 * the email has an account.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { forgotPasswordAction } from "@/app/[locale]/(auth)/actions";
import { Captcha } from "@/components/auth/captcha";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { RESET_SENT } from "@/constants/auth";

/** The forgot-password form, replaced by the same message for every email once sent. */
export const ForgotPasswordForm = () => {
  const t = useTranslations("auth");
  const tr = useTranslations();
  const [state, submit] = useActionState(forgotPasswordAction, {});
  if (state.ok) return <p>{tr(RESET_SENT)}</p>;
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Field
        name="email"
        label={t("form.email")}
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        attempt={state}
        error={state.fields?.email}
      />
      <Captcha attempt={state} action="forgot-password" />
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("form.sending")}>{t("form.sendResetLink")}</SubmitButton>
    </form>
  );
};
