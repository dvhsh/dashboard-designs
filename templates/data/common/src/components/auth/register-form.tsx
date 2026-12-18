/**
 * @file register-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Make an account: the first one, from an invite, or with open sign-up.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { registerAction } from "@/app/[locale]/(auth)/actions";
import { Captcha } from "@/components/auth/captcha";
import { PasskeyEnrol } from "@/components/auth/passkey-enrol";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_MIN, SIGN_IN } from "@/constants/auth";
import { Link } from "@/i18n/navigation";
import { useText } from "@/i18n/use-text";

/** The register form. `token` comes from an invite link; `email` is fixed when the invite names one. */
export const RegisterForm = ({
  token,
  email,
  minAge,
}: {
  token?: string;
  email?: string | null;
  /** Legal mode's age floor: shows the required age and terms box. */
  minAge?: number;
}) => {
  const t = useTranslations("auth");
  const text = useText();
  const [state, submit] = useActionState(registerAction, {});
  if (state.enrol)
    return (
      <PasskeyEnrol
        token={state.enrol}
        signIn={!state.verify}
        next={state.verify ? "/sign-in?notice=verify" : "/overview"}
      />
    );
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      {token ? <Input type="hidden" name="token" value={token} /> : null}
      <Field
        name="name"
        label={t("form.name")}
        autoComplete="name"
        required
        defaultValue={state.values?.name}
        attempt={state}
        error={state.fields?.name}
      />
      <Field
        name="email"
        label={t("form.email")}
        type="email"
        autoComplete="email"
        required
        readOnly={Boolean(email)}
        defaultValue={email ?? state.values?.email}
        attempt={state}
        error={state.fields?.email}
      />
      {SIGN_IN.password ? (
        <Field
          name="password"
          label={t("form.password")}
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          attempt={state}
          error={state.fields?.password}
          hint={t("form.passwordHint", { min: PASSWORD_MIN })}
        />
      ) : null}
      {minAge ? (
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex items-start gap-2">
            <Checkbox
              id="acceptLegal"
              name="acceptLegal"
              required
              aria-describedby={state.fields?.acceptLegal ? "acceptLegal-error" : undefined}
            />
            <Label htmlFor="acceptLegal">{t("form.acceptLegal", { age: minAge })}</Label>
          </div>
          <p className="flex gap-3">
            <Link href="/legal/terms">{t("form.readTerms")}</Link>
            <Link href="/legal/privacy">{t("form.readPrivacy")}</Link>
          </p>
          {state.fields?.acceptLegal ? (
            <p id="acceptLegal-error" className="text-danger">
              {text(state.fields.acceptLegal)}
            </p>
          ) : null}
        </div>
      ) : null}
      <Captcha attempt={state} action="register" />
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("form.creatingAccount")}>
        {t("form.createAccount")}
      </SubmitButton>
    </form>
  );
};
