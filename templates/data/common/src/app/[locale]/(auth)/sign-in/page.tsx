/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sign in. Signed-in visitors go straight to the overview.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { type Search, SignInBody } from "@/components/auth/sign-in-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { titled } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export const generateMetadata = titled("auth.titles.signIn");

/** The sign-in page; `?next=` is where to return after. */
const SignInPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = useTranslations("auth");
  return (
    <AuthCard title={t("titles.signIn")}>
      <Suspense fallback={<CardSkeleton />}>
        <SignInBody searchParams={searchParams} />
      </Suspense>
      <p className="text-muted-fg text-sm">
        {SIGN_IN.password ? (
          <Link href="/forgot-password">{t("forgotLink")}</Link>
        ) : (
          <Link href="/lost-passkey">{t("lostLink")}</Link>
        )}
      </p>
      <p className="text-muted-fg text-sm">
        {t.rich("newHere", { link: (c) => <Link href="/register">{c}</Link> })}
      </p>
    </AuthCard>
  );
};

export default SignInPage;
