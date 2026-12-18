/**
 * @file reset-password-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of the reset page: the token from `?token=`.
 * @whererun [SERVER]
 */

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import type { Search } from "@/components/auth/sign-in-body";
import { Link } from "@/i18n/navigation";

/** The form when the link carries a token, else a way to ask for a new one. */
export const ResetPasswordBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const { token } = await searchParams;
  if (typeof token === "string" && token) return <ResetPasswordForm token={token} />;
  return (
    <p>
      This reset link is not complete. <Link href="/forgot-password">Ask for a new one</Link>.
    </p>
  );
};
