/**
 * @file lost-passkey-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Ask for a link to add a passkey. Works before JavaScript loads; the answer never
 * says whether the email has an account.
 * @whererun [CLIENT]
 */
"use client";

import { useActionState } from "react";
import { lostPasskeyAction } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { RECOVER_SENT } from "@/constants/auth";

/** The lost-passkey form, replaced by the same message for every email once sent. */
export const LostPasskeyForm = () => {
  const [state, submit] = useActionState(lostPasskeyAction, {});
  if (state.ok) return <p>{RECOVER_SENT}</p>;
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fields?.email}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Sending link">Send link</SubmitButton>
    </form>
  );
};
