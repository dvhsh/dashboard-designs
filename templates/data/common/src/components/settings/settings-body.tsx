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
import { InvitePanel } from "@/components/settings/invite-panel";
import { NameForm } from "@/components/settings/name-form";
import { Card } from "@/components/shared/card";
import { ThemeSwitch } from "@/components/shared/motion/theme-switch";
import { Link } from "@/i18n/navigation";
import { getAuth } from "@/lib/auth/auth";
import { listInvites } from "@/lib/auth/invites";
import { can, ROLES } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

/** The request-time part: the user, and invites for admins. */
export const SettingsBody = async () => {
  const t = await getTranslations("settings");
  const actor = await requirePageUser("/settings");
  const session = await (await getAuth()).api.getSession({ headers: await headers() });
  const invites = can(actor, "invite:read")
    ? await listInvites(actor, { db: await getDb() })
    : null;
  return (
    <>
      <Card>
        <h2 className="font-semibold">{t("profile")}</h2>
        <NameForm name={session?.user.name ?? ""} />
        <AvatarForm image={session?.user.image ?? null} />
        <p className="text-muted-fg text-sm">{t("email", { email: session?.user.email ?? "" })}</p>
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
