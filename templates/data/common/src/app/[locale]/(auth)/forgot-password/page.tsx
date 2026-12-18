/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The forgot-password page: email in, reset link out.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Forgot password" };

/** The forgot-password page. */
const ForgotPasswordPage = () => (
  <AuthCard title="Forgot password">
    <ForgotPasswordForm />
    <p className="text-muted-fg text-sm">
      Remembered it? <Link href="/sign-in">Sign in</Link>
    </p>
  </AuthCard>
);

export default ForgotPasswordPage;
