/**
 * @file sign-in-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Email and password sign-in. Works before JavaScript loads.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signInAction } from "@/app/[locale]/(auth)/actions";
import { Captcha } from "@/components/auth/captcha";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { SIGN_IN } from "@/constants/auth";

/** The sign-in form. `next` is where to go after; the server checks it is same-site. */
export const SignInForm = ({ next }: { next: string }) => {
  const t = useTranslations("auth");
  const [state, submit] = useActionState(signInAction, {});
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Input type="hidden" name="next" value={next} />
      <Field
        name="email"
        label={t("form.email")}
        type="email"
        autoComplete={SIGN_IN.passkey ? "username webauthn" : "email"}
        required
        defaultValue={state.values?.email}
        attempt={state}
        error={state.fields?.email}
      />
      <Field
        name="password"
        label={t("form.password")}
        type="password"
        autoComplete="current-password"
        required
        attempt={state}
        error={state.fields?.password}
      />
      <Captcha attempt={state} action="sign-in" />
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("form.signingIn")}>{t("signIn")}</SubmitButton>
    </form>
  );
};
