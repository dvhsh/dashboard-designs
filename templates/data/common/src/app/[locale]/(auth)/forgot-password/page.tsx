/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The forgot-password page: email in, reset link out.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { titled } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export const generateMetadata = titled("auth.titles.forgot");

/** The forgot-password page. */
const ForgotPasswordPage = () => {
  const t = useTranslations("auth");
  return (
    <AuthCard title={t("titles.forgot")}>
      <ForgotPasswordForm />
      <p className="text-muted-fg text-sm">
        {t.rich("remembered", { link: (c) => <Link href="/sign-in">{c}</Link> })}
      </p>
    </AuthCard>
  );
};

export default ForgotPasswordPage;
