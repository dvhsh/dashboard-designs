/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accept an invite from a one-time link, /invite?token=.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { InviteBody } from "@/components/auth/invite-body";
import type { Search } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { titled } from "@/i18n/metadata";

// No referrer: the token is in the URL and must not reach a site this page links to.
export const generateMetadata = titled("auth.titles.invite", undefined, {
  referrer: "no-referrer",
});

/** The invite page. */
const InvitePage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = useTranslations("auth");
  return (
    <AuthCard title={t("titles.invite")}>
      <Suspense fallback={<CardSkeleton />}>
        <InviteBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
};

export default InvitePage;
