/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Add a passkey from an emailed link, then sign in. A 404 with passkeys off.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AddPasskeyBody } from "@/components/auth/add-passkey-body";
import { AuthCard } from "@/components/auth/auth-card";
import type { Search } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { titled } from "@/i18n/metadata";

// No referrer: the token is in the URL and must not reach a site this page links to.
export const generateMetadata = titled("auth.titles.addPasskey", undefined, {
  referrer: "no-referrer",
});

/** The add-a-passkey page. */
const AddPasskeyPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = useTranslations("auth");
  if (!SIGN_IN.passkey) notFound();
  return (
    <AuthCard title={t("titles.addPasskey")}>
      <Suspense fallback={<CardSkeleton />}>
        <AddPasskeyBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
};

export default AddPasskeyPage;
