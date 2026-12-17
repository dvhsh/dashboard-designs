/**
 * @file register-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Make an account: the first one, from an invite, or with open sign-up.
 * @whererun [CLIENT]
 */
"use client";

import { useActionState } from "react";
import { registerAction } from "@/app/(auth)/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { PASSWORD_MIN } from "@/constants/auth";

/** The register form. `token` comes from an invite link; `email` is fixed when the invite names one. */
export const RegisterForm = ({ token, email }: { token?: string; email?: string | null }) => {
  const [state, submit] = useActionState(registerAction, {});
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      {token ? <Input type="hidden" name="token" value={token} /> : null}
      <Field
        name="name"
        label="Name"
        autoComplete="name"
        required
        defaultValue={state.values?.name}
        error={state.fields?.name}
      />
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        readOnly={Boolean(email)}
        defaultValue={email ?? state.values?.email}
        error={state.fields?.email}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        error={state.fields?.password ?? `At least ${PASSWORD_MIN} characters.`}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Creating account">Create account</SubmitButton>
    </form>
  );
};
