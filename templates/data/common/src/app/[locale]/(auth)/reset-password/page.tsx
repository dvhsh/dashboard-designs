/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The reset page a reset email links to (`?token=`).
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordBody } from "@/components/auth/reset-password-body";
import type { Search } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";

// No referrer: the token is in the URL and must not reach a site this page links to.
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

/** The reset page. */
const ResetPasswordPage = ({ searchParams }: { searchParams: Promise<Search> }) => (
  <AuthCard title="Choose a new password">
    <Suspense fallback={<CardSkeleton />}>
      <ResetPasswordBody searchParams={searchParams} />
    </Suspense>
  </AuthCard>
);

export default ResetPasswordPage;
