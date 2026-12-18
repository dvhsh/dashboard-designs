/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TOTP setup for a signed-in account, and the only page an account the TOTP policy\n * holds can reach. A 404 with TOTP off.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SetupTotpBody } from "@/components/auth/setup-totp-body";
import { TwoFactorSetup } from "@/components/settings/two-factor-setup";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("auth.titles.setup");

/** The setup page. */
const SetupTotpPage = () => {
  const t = useTranslations("auth");
  if (!SIGN_IN.totp) notFound();
  return (
    <AuthCard title={t("titles.setup")}>
      <Suspense fallback={<CardSkeleton />}>
        <SetupTotpBody>
          <TwoFactorSetup next="/overview" />
        </SetupTotpBody>
      </Suspense>
    </AuthCard>
  );
};

export default SetupTotpPage;
