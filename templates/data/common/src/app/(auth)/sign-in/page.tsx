/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sign in. Signed-in visitors go straight to the overview.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/sign-in-form";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { signedIn } from "@/lib/auth/request-deps";
import { safeNext } from "@/utils/safe-next";

export const metadata: Metadata = { title: "Sign in" };

type Search = Record<string, string | string[] | undefined>;

/** The request-time part: the session check and `?next=`. */
const SignInBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  if (await signedIn()) redirect("/overview");
  const { next } = await searchParams;
  return <SignInForm next={safeNext(typeof next === "string" ? next : "/overview")} />;
};

/** The sign-in page; `?next=` is where to return after. */
const SignInPage = ({ searchParams }: { searchParams: Promise<Search> }) => (
  <AuthCard title="Sign in">
    <Suspense fallback={<CardSkeleton />}>
      <SignInBody searchParams={searchParams} />
    </Suspense>
    <p className="text-muted-fg text-sm">
      New here? <Link href="/register">Create an account</Link>
    </p>
  </AuthCard>
);

export default SignInPage;
