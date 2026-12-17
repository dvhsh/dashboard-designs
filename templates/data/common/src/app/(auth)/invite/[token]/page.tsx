/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accept an invite: shows the form when the link is live, or why it is not.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { checkInvite } from "@/lib/auth/invites";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Accept invite", referrer: "no-referrer" };

type Params = Promise<{ token: string }>;

/** The request-time part: is the link live? The server checks again on submit. */
const InviteBody = async ({ params }: { params: Params }) => {
  const { token } = await params;
  const invite = await checkInvite(token, { db: await getDb() });
  if (invite) return <RegisterForm token={token} email={invite.email} />;
  return (
    <>
      <p>This invite link has expired, was used, or was revoked. Ask for a new one.</p>
      <p className="text-muted-fg text-sm">
        Have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </>
  );
};

/** The invite page. */
const InvitePage = ({ params }: { params: Params }) => (
  <AuthCard title="Accept invite">
    <Suspense fallback={<CardSkeleton />}>
      <InviteBody params={params} />
    </Suspense>
  </AuthCard>
);

export default InvitePage;
