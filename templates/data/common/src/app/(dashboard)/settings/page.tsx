/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Settings: name, theme and, for admins, invites. Links to Security.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { InvitePanel } from "@/components/settings/invite-panel";
import { NameForm } from "@/components/settings/name-form";
import { Card } from "@/components/shared/card";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { ThemeSwitch } from "@/components/shared/motion/theme-switch";
import { getAuth } from "@/lib/auth/auth";
import { listInvites } from "@/lib/auth/invites";
import { can, ROLES } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Settings" };

/** The request-time part: the user, and invites for admins. */
const SettingsBody = async () => {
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

/** The settings page. */
const SettingsPage = () => (
  <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
    <h1 className="text-xl font-semibold">Settings</h1>
    <Suspense fallback={<CardSkeleton />}>
      <SettingsBody />
    </Suspense>
  </main>
);

export default SettingsPage;
