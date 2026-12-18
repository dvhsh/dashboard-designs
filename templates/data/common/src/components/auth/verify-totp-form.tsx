/**
 * @file verify-totp-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sign-in challenge: a code from the authenticator app or a backup code, and\n * "Trust this device". Works before JavaScript loads.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { verifyTotpAction } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TRUST_DEVICE_DAYS } from "@/constants/auth";

/** The code form. `next` is where to go after; the server checks it is same-site. */
export const VerifyTotpForm = ({ next }: { next: string }) => {
  const t = useTranslations("auth");
  const [state, submit] = useActionState(verifyTotpAction, {});
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Input type="hidden" name="next" value={next} />
      <Field
        name="code"
        label={t("form.code")}
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        required
        attempt={state}
        error={state.fields?.code}
        hint={t("form.codeHint")}
      />
      <Label className="flex items-center gap-2 text-sm">
        <Checkbox name="trust" />
        {t("form.trustDevice", { days: TRUST_DEVICE_DAYS })}
      </Label>
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("form.checking")}>{t("form.continue")}</SubmitButton>
    </form>
  );
};
