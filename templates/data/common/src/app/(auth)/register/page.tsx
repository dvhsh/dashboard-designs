/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Register: the first account, or open sign-up. Otherwise it says to ask for an invite.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { getAuth } from "@/lib/auth/auth";
import { signupMode } from "@/lib/auth/invites";
import { signedIn } from "@/lib/auth/request-deps";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Create an account" };

/** The request-time part: who may register right now. */
const RegisterBody = async () => {
  if (await signedIn()) redirect("/overview");
  const mode = await signupMode({ auth: await getAuth(), db: await getDb() });
  if (mode === "invite")
    return <p>Accounts are by invite only. Ask an admin for an invite link.</p>;
  return (
    <>
      {mode === "bootstrap" ? (
        <p className="text-muted-fg text-sm">This is the first account, so it becomes the admin.</p>
      ) : null}
      <RegisterForm />
    </>
  );
};

/** The register page. Invite holders arrive at /invite/<token> instead. */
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
