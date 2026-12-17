/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TOTP setup for a signed-in account, and the only page an account the TOTP policy\n * holds can reach. A 404 with TOTP off.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SetupTotpBody } from "@/components/auth/setup-totp-body";
import { TwoFactorSetup } from "@/components/settings/two-factor-setup";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";

export const metadata: Metadata = { title: "Set up two-factor" };

/** The setup page. */
const SetupTotpPage = () => {
  if (!SIGN_IN.totp) notFound();
  return (
    <AuthCard title="Set up two-factor">
      <Suspense fallback={<CardSkeleton />}>
        <SetupTotpBody>
          <TwoFactorSetup next="/overview" />
        </SetupTotpBody>
      </Suspense>
    </AuthCard>
  );
};

export default SetupTotpPage;
