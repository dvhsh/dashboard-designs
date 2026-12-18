/**
 * @file settings-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of settings: the user, and invites for admins.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { AvatarForm } from "@/components/settings/avatar-form";
import { DeleteAccount } from "@/components/settings/delete-account";
import { EmailForm } from "@/components/settings/email-form";
import { InvitePanel } from "@/components/settings/invite-panel";
import { NameForm } from "@/components/settings/name-form";
import { Card } from "@/components/shared/card";
import { Disclosure } from "@/components/shared/disclosure";
import { ThemeSwitch } from "@/components/shared/motion/theme-switch";
import { Link } from "@/i18n/navigation";
import { getAuth } from "@/lib/auth/auth";
import { listInvites } from "@/lib/auth/invites";
import { hasPassword } from "@/lib/auth/passkeys";
import { can, ROLES } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

/** The request-time part: the user, and invites for admins. */
export const SettingsBody = async () => {
  const t = await getTranslations("settings");
  const actor = await requirePageUser("/settings");
  const auth = await getAuth();
  // Independent reads, side by side.
  const [session, invites, withPassword] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    can(actor, "invite:read") ? listInvites(actor, { db: await getDb() }) : Promise.resolve(null),
    hasPassword(auth, actor.id),
  ]);
  return (
    <>
      <Card>
        <h2 className="font-semibold">{t("profile")}</h2>
        <NameForm name={session?.user.name ?? ""} />
        <AvatarForm image={session?.user.image ?? null} />
        <EmailForm email={session?.user.email ?? ""} />
      </Card>
      <Card>
        <h2 className="font-semibold">{t("account.title")}</h2>
        <p className="text-sm">
          {/* A download, not a page. */}
          <a href="/api/account/export" download>
            {t("account.download")}
          </a>
        </p>
        <p className="text-muted-fg text-sm">{t("account.downloadHint")}</p>
        {/* Deleting sits apart from everyday actions, behind a disclosure. */}
        <Disclosure summary={t("account.danger")} className="border-border mt-3 border-t pt-3">
          <DeleteAccount hasPassword={withPassword} />
        </Disclosure>
      </Card>
      <Card>
        <h2 className="font-semibold">{t("appearance")}</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm">{t("theme")}</span>
          <ThemeSwitch />
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold">{t("security")}</h2>
        <p className="text-sm">
          <Link href="/settings/security">{t("securityLink")}</Link>
        </p>
        <p className="text-sm">
          <Link href="/settings/workspace">{t("workspaceLink")}</Link>
        </p>
      </Card>
      {invites ? (
        <Card>
          <h2 className="font-semibold">{t("invites")}</h2>
          <InvitePanel
            roles={Object.keys(ROLES)}
            invites={invites.map(({ id, email, role, expiresAt }) => ({
              id,
              email,
              role,
              expiresAt,
            }))}
          />
        </Card>
      ) : null}
    </>
  );
};
