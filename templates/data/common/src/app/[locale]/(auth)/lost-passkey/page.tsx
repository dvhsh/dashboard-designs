/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Lost passkey: ask for an emailed link to add a new one. A 404 with passkeys off.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthCard } from "@/components/auth/auth-card";
import { LostPasskeyForm } from "@/components/auth/lost-passkey-form";
import { SIGN_IN } from "@/constants/auth";
import { titled } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export const generateMetadata = titled("auth.titles.lost");

/** The lost-passkey page. */
const LostPasskeyPage = () => {
  const t = useTranslations("auth");
  if (!SIGN_IN.passkey) notFound();
  return (
    <AuthCard title={t("titles.lost")}>
      <p className="text-muted-fg text-sm">{t("lostIntro")}</p>
      <LostPasskeyForm />
      <p className="text-muted-fg text-sm">
        {t.rich("foundIt", { link: (c) => <Link href="/sign-in">{c}</Link> })}
      </p>
    </AuthCard>
  );
};

export default LostPasskeyPage;
