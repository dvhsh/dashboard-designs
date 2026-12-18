/**
 * @file magic-link-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Ask for an emailed sign-in link. Works before JavaScript loads; the answer never says\n * whether the email has an account.
 * @whererun [CLIENT]
 */
"use client";

import { useActionState } from "react";
import { magicLinkAction } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { MAGIC_LINK_SENT, SIGN_IN } from "@/constants/auth";

/**
 * The sign-in link form, replaced by the same message for every email once sent.
 */
export const MagicLinkForm = () => {
  const [state, submit] = useActionState(magicLinkAction, {});
  if (state.ok) return <p>{MAGIC_LINK_SENT}</p>;
  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <Field
        name="email"
        id="field-link-email"
        label={SIGN_IN.password ? "Or get a sign-in link by email" : "Email"}
        type="email"
        // Passkeys in the email field's autofill, as on the password form.
        autoComplete={SIGN_IN.passkey && !SIGN_IN.password ? "username webauthn" : "email"}
        required
        defaultValue={state.values?.email}
        error={state.fields?.email}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Sending link">Email me a sign-in link</SubmitButton>
    </form>
  );
};
