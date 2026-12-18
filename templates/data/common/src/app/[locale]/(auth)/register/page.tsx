/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Register: the first account, or open sign-up. Otherwise it says to ask for an invite.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterBody } from "@/components/auth/register-body";
import { FormSkeleton } from "@/components/shared/form-skeleton";
import { SIGN_IN } from "@/constants/auth";
import { titled } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export const generateMetadata = titled("auth.titles.register");

/** Stands in for the register form: name, email and, with passwords on, a password with its hint. */
const SKELETON_FIELDS = [
  { name: "name" },
  { name: "email" },
  ...(SIGN_IN.password ? [{ name: "password", hint: true }] : []),
];

/** The register page. Invite holders arrive at /invite?token= instead. */
const RegisterPage = () => {
  const t = useTranslations("auth");
  return (
    <AuthCard title={t("titles.register")}>
      <Suspense fallback={<FormSkeleton fields={SKELETON_FIELDS} />}>
        <RegisterBody />
      </Suspense>
      <p className="text-muted-fg text-sm">
        {t.rich("haveAccount", { link: (c) => <Link href="/sign-in">{c}</Link> })}
      </p>
    </AuthCard>
  );
};

export default RegisterPage;
