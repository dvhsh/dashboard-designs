/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Add a passkey from an emailed link, then sign in. A 404 with passkeys off.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddPasskeyBody } from "@/components/auth/add-passkey-body";
import { AuthCard } from "@/components/auth/auth-card";
import type { Search } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";

// No referrer: the token is in the URL and must not reach a site this page links to.
export const metadata: Metadata = { title: "Add a passkey", referrer: "no-referrer" };

/** The add-a-passkey page. */
const AddPasskeyPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  if (!SIGN_IN.passkey) notFound();
  return (
    <AuthCard title="Add a passkey">
      <Suspense fallback={<CardSkeleton />}>
        <AddPasskeyBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
};

export default AddPasskeyPage;
