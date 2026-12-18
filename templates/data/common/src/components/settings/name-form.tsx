/**
 * @file name-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Change the display name.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { renameAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { CheckDraw } from "@/components/shared/motion/check-draw";
import { SubmitButton } from "@/components/shared/submit-button";
import { announce } from "@/lib/feedback/announce";

/** Name field and Save. Says "Saved" once it is. */
export const NameForm = ({ name }: { name: string }) => {
  const t = useTranslations("settings");
  const [state, submit] = useActionState(renameAction, {});
  useEffect(() => {
    if (state.ok) announce(t("name.saved"));
  }, [state, t]);
  return (
    <form action={submit} className="flex flex-col gap-3" noValidate>
      <Field
        name="name"
        label={t("name.label")}
        autoComplete="name"
        required
        defaultValue={state.values?.name ?? name}
        attempt={state}
        error={state.fields?.name}
      />
      <FormError message={state.error} />
      <div className="flex items-center gap-3">
        <SubmitButton pendingLabel={t("name.saving")}>{t("name.save")}</SubmitButton>
        {state.ok ? (
          <p className="text-success inline-flex items-center gap-1 text-sm">
            <CheckDraw drawn className="size-3" />
            {t("name.saved")}
          </p>
        ) : null}
      </div>
    </form>
  );
};
