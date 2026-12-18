/**
 * @file setup-totp-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of /setup-2fa: signed out goes to sign-in; an account the TOTP\n * policy does not hold goes to Security.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { TOTP_REQUIRED } from "@/constants/auth";
import { localeRedirect } from "@/i18n/redirect";
import { requireSetupUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";

/** The session check, then `children` (the setup flow). */
export const SetupTotpBody = async ({ children }: { children: ReactNode }) => {
  const t = await getTranslations();
  const actor = await requireSetupUser().catch(async (error: unknown) => {
    if (error instanceof AppError && error.code === "UNAUTHORIZED")
      await localeRedirect("/sign-in?next=%2Fsetup-2fa");
    throw error;
  });
  if (!actor.needsTotp) await localeRedirect("/settings/security");
  return (
    <>
      <p className="text-sm">{t(TOTP_REQUIRED)}</p>
      {children}
    </>
  );
};
