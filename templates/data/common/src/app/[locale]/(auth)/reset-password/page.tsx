/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The reset page a reset email links to (`?token=`).
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordBody } from "@/components/auth/reset-password-body";
import type { Search } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { titled } from "@/i18n/metadata";

// No referrer: the token is in the URL and must not reach a site this page links to.
export const generateMetadata = titled("auth.titles.reset", undefined, { referrer: "no-referrer" });

/** The reset page. */
const ResetPasswordPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = useTranslations("auth");
  return (
    <AuthCard title={t("titles.reset")}>
      <Suspense fallback={<CardSkeleton />}>
        <ResetPasswordBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
};

export default ResetPasswordPage;
