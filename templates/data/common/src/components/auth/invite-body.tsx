/**
 * @file invite-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of an invite: is the link live?
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/components/auth/register-form";
import type { Search } from "@/components/auth/sign-in-body";
import { Link } from "@/i18n/navigation";
import { checkInvite } from "@/lib/auth/invites";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";

/** The form when `?token=` opens a live invite, else why not. The server checks again on submit. */
export const InviteBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = await getTranslations("auth");
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  const invite = await checkInvite(value, { db: await getDb() });
  if (invite)
    return <RegisterForm token={value} email={invite.email} minAge={legalConfig(env)?.minAge} />;
  return (
    <>
      <p>{t("inviteExpired")}</p>
      <p className="text-muted-fg text-sm">
        {t.rich("haveAccount", { link: (c) => <Link href="/sign-in">{c}</Link> })}
      </p>
    </>
  );
};
