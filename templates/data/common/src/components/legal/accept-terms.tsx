/**
 * @file accept-terms.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The re-acceptance page's form: links to the changed documents, and Accept.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { acceptTermsAction } from "@/app/[locale]/legal/accept/actions";
import { PendingButton } from "@/components/shared/pending-button";
import { Link } from "@/i18n/navigation";

/** The form. */
export const AcceptTerms = () => {
  const t = useTranslations("account.acceptTerms");
  const a = useTranslations("auth.form");
  return (
    <div className="flex flex-col gap-3">
      <p>{t("body")}</p>
      <p className="flex gap-3 text-sm">
        <Link href="/legal/terms">{a("readTerms")}</Link>
        <Link href="/legal/privacy">{a("readPrivacy")}</Link>
      </p>
      <PendingButton
        pendingLabel={t("accepting")}
        action={async () => {
          await acceptTermsAction();
          window.location.assign("/overview");
        }}
      >
        {t("accept")}
      </PendingButton>
    </div>
  );
};
