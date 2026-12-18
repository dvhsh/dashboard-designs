/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sign in. Signed-in visitors go straight to the overview.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { type Search, SignInBody } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Sign in" };

/** The sign-in page; `?next=` is where to return after. */
const SignInPage = ({ searchParams }: { searchParams: Promise<Search> }) => (
  <AuthCard title="Sign in">
    <Suspense fallback={<CardSkeleton />}>
      <SignInBody searchParams={searchParams} />
    </Suspense>
    <p className="text-muted-fg text-sm">
      {SIGN_IN.password ? (
        <Link href="/forgot-password">Forgot password?</Link>
      ) : (
        <Link href="/lost-passkey">Lost your passkey?</Link>
      )}
    </p>
    <p className="text-muted-fg text-sm">
      New here? <Link href="/register">Create an account</Link>
    </p>
  </AuthCard>
);

export default SignInPage;
