/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Register: the first account, or open sign-up. Otherwise it says to ask for an invite.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterBody } from "@/components/auth/register-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Create an account" };

/** The register page. Invite holders arrive at /invite?token= instead. */
const RegisterPage = () => (
  <AuthCard title="Create an account">
    <Suspense fallback={<CardSkeleton />}>
      <RegisterBody />
    </Suspense>
    <p className="text-muted-fg text-sm">
      Have an account? <Link href="/sign-in">Sign in</Link>
    </p>
  </AuthCard>
);

export default RegisterPage;
