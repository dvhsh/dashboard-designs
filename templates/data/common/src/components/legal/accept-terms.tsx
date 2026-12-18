/**
 * @file accept-terms.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The re-acceptance form: links to the documents, the age and terms box, and Accept. Everyone confirms their age here too, including people who signed up another way.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { acceptTermsAction } from "@/app/[locale]/legal/accept/actions";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";

/** The form; `minAge` is legal mode's age floor. */
export const AcceptTerms = ({ minAge }: { minAge: number }) => {
  const t = useTranslations("account.acceptTerms");
  const a = useTranslations("auth.form");
  const [state, submit] = useActionState(acceptTermsAction, {});
  return (
    <form action={submit} className="flex flex-col gap-3">
      <p>{t("body")}</p>
      <p className="flex gap-3 text-sm">
        <Link href="/legal/terms">{a("readTerms")}</Link>
        <Link href="/legal/privacy">{a("readPrivacy")}</Link>
      </p>
      <div className="flex items-start gap-2 text-sm">
        <Checkbox id="acceptLegal" name="acceptLegal" required />
        <Label htmlFor="acceptLegal">{a("acceptLegal", { age: minAge })}</Label>
      </div>
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("accepting")}>{t("accept")}</SubmitButton>
    </form>
  );
};
