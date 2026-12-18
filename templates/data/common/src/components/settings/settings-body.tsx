/**
 * @file settings-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of settings: the user, and invites for admins.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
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
  const actor = await requirePageUser("/settings");
  const session = await (await getAuth()).api.getSession({ headers: await headers() });
  const invites = can(actor, "invite:read")
    ? await listInvites(actor, { db: await getDb() })
    : null;
  return (
    <>
      <Card>
        <h2 className="font-semibold">Profile</h2>
        <NameForm name={session?.user.name ?? ""} />
        <p className="text-muted-fg text-sm">Email: {session?.user.email}</p>
      </Card>
      <Card>
        <h2 className="font-semibold">Appearance</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm">Theme</span>
          <ThemeSwitch />
        </div>
      </Card>
      <Card>
        <h2 className="font-semibold">Security</h2>
        <p className="text-sm">
          <Link href="/settings/security">Password, devices and API keys</Link>
        </p>
      </Card>
      {invites ? (
        <Card>
          <h2 className="font-semibold">Invites</h2>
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
