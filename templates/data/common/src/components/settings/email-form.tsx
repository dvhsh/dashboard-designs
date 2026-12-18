/**
 * @file email-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Change the account's email: the new address, and a note that the change waits for the confirmation links.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { changeEmailAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { announce } from "@/lib/feedback/announce";

/** The form; `email` is the current address. */
export const EmailForm = ({ email }: { email: string }) => {
  const t = useTranslations("settings.email");
  const [state, submit] = useActionState(changeEmailAction, {});
  const sent = state.ok ? t("sent", { email: state.values?.email ?? "" }) : null;
  useEffect(() => {
    if (sent) announce(sent);
  }, [sent]);
  return (
    <form action={submit} className="flex flex-col gap-3" noValidate>
      <Field
        name="email"
        type="email"
        label={t("label")}
        autoComplete="email"
        required
        defaultValue={state.values?.email ?? email}
        attempt={state}
        error={state.fields?.email}
      />
      <FormError message={state.error} />
      {state.ok ? <p className="text-sm">{sent}</p> : null}
      <SubmitButton pendingLabel={t("saving")}>{t("save")}</SubmitButton>
    </form>
  );
};
