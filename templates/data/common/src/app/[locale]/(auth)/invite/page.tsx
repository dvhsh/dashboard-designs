/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accept an invite from a one-time link, /invite?token=.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { InviteBody } from "@/components/auth/invite-body";
import type { Search } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";

// No referrer: the token is in the URL and must not reach a site this page links to.
export const metadata: Metadata = { title: "Accept invite", referrer: "no-referrer" };

/** The invite page. */
const InvitePage = ({ searchParams }: { searchParams: Promise<Search> }) => (
  <AuthCard title="Accept invite">
    <Suspense fallback={<CardSkeleton />}>
      <InviteBody searchParams={searchParams} />
    </Suspense>
  </AuthCard>
);

export default InvitePage;
