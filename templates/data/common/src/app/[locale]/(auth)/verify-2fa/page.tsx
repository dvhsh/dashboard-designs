/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sign-in challenge after a password or magic link, for an account with TOTP on.\n * A 404 with TOTP off.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import type { Search } from "@/components/auth/sign-in-body";
import { VerifyTotpBody } from "@/components/auth/verify-totp-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Two-factor code" };

/** The two-factor challenge page. */
const VerifyTotpPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  if (!SIGN_IN.totp) notFound();
  return (
    <AuthCard title="Two-factor code">
      <p className="text-muted-fg text-sm">Open your authenticator app and enter the code.</p>
      <Suspense fallback={<CardSkeleton />}>
        <VerifyTotpBody searchParams={searchParams} />
      </Suspense>
      <p className="text-muted-fg text-sm">
        Lost your phone and your backup codes? Ask an admin for a new invite.{" "}
        <Link href="/sign-in">Back to sign in</Link>
      </p>
    </AuthCard>
  );
};

export default VerifyTotpPage;
