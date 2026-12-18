/**
 * @file register-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of register: who may make an account right now.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/components/auth/register-form";
import { localeRedirect } from "@/i18n/redirect";
import { getAuth } from "@/lib/auth/auth";
import { signupMode } from "@/lib/auth/invites";
import { signedIn } from "@/lib/auth/request-deps";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";

/** The request-time part: who may register right now. */
export const RegisterBody = async () => {
  const t = await getTranslations("auth");
  if (await signedIn()) await localeRedirect("/overview");
  const mode = await signupMode({ auth: await getAuth(), db: await getDb() });
  if (mode === "invite") return <p>{t("inviteOnlyIntro")}</p>;
  return (
    <>
      {mode === "bootstrap" ? <p className="text-muted-fg text-sm">{t("firstAccount")}</p> : null}
      <RegisterForm minAge={legalConfig(env)?.minAge} />
    </>
  );
};
