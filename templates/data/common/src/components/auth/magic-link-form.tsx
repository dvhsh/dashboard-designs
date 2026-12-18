/**
 * @file magic-link-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Ask for an emailed sign-in link. Works before JavaScript loads; the answer never says\n * whether the email has an account.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { magicLinkAction } from "@/app/[locale]/(auth)/actions";
import { Captcha } from "@/components/auth/captcha";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { MAGIC_LINK_SENT, SIGN_IN } from "@/constants/auth";

/**
 * The sign-in link form, replaced by the same message for every email once sent.
 */
export const MagicLinkForm = () => {
  const t = useTranslations("auth");
  const tr = useTranslations();
  const [state, submit] = useActionState(magicLinkAction, {});
  if (state.ok) return <p>{tr(MAGIC_LINK_SENT)}</p>;
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Field
        name="email"
        id="field-link-email"
        label={SIGN_IN.password ? t("form.orLinkByEmail") : t("form.email")}
        type="email"
        // Passkeys in the email field's autofill, as on the password form.
        autoComplete={SIGN_IN.passkey && !SIGN_IN.password ? "username webauthn" : "email"}
        required
        defaultValue={state.values?.email}
        attempt={state}
        error={state.fields?.email}
      />
      <Captcha attempt={state} action="magic-link" />
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("form.sending")}>{t("form.emailMeLink")}</SubmitButton>
    </form>
  );
};
