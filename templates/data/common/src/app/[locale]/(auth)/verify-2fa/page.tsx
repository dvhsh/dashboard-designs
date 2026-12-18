/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sign-in challenge after a password or magic link, for an account with TOTP on.\n * A 404 with TOTP off.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import type { Search } from "@/components/auth/sign-in-body";
import { VerifyTotpBody } from "@/components/auth/verify-totp-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { titled } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export const generateMetadata = titled("auth.titles.verify");

/** The two-factor challenge page. */
const VerifyTotpPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = useTranslations("auth");
  if (!SIGN_IN.totp) notFound();
  return (
    <AuthCard title={t("titles.verify")}>
      <p className="text-muted-fg text-sm">{t("verifyIntro")}</p>
      <Suspense fallback={<CardSkeleton />}>
        <VerifyTotpBody searchParams={searchParams} />
      </Suspense>
      <p className="text-muted-fg text-sm">
        {t("verifyLost")} <Link href="/sign-in">{t("backToSignIn")}</Link>
      </p>
    </AuthCard>
  );
};

export default VerifyTotpPage;
