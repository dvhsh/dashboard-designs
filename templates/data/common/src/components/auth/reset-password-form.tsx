/**
 * @file reset-password-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Choose a new password from a reset link. Works before JavaScript loads.
 * @whererun [CLIENT]
 */
"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { PASSWORD_MIN } from "@/constants/auth";

/** The new-password form. `token` comes from the reset link. */
export const ResetPasswordForm = ({ token }: { token: string }) => {
  const [state, submit] = useActionState(resetPasswordAction, {});
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Input type="hidden" name="token" value={token} />
      <Field
        name="newPassword"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        error={state.fields?.newPassword ?? `At least ${PASSWORD_MIN} characters.`}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Saving">Set password</SubmitButton>
    </form>
  );
};
