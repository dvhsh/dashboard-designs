/**
 * @file security-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of security: password, devices and API keys.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { KeyPanel } from "@/components/settings/key-panel";
import { PasswordForm } from "@/components/settings/password-form";
import { SessionList } from "@/components/settings/session-list";
import { Card } from "@/components/shared/card";
import { getAuth } from "@/lib/auth/auth";
import { listKeys, listSessions } from "@/lib/auth/forms";
import { heldPermissions } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";

/** The request-time part: sessions and keys. */
export const SecurityBody = async () => {
  const actor = await requirePageUser("/settings/security");
  const deps = { auth: await getAuth(), headers: await headers() };
  const [sessions, keys] = await Promise.all([listSessions(deps), listKeys(deps)]);
  return (
    <>
      <Card>
        <h2 className="font-semibold">Password</h2>
        <PasswordForm />
      </Card>
      <Card>
        <h2 className="font-semibold">Devices</h2>
        <SessionList sessions={sessions} />
      </Card>
      <Card>
        <h2 className="font-semibold">API keys</h2>
        <KeyPanel keys={keys} permissions={heldPermissions(actor)} />
      </Card>
    </>
  );
};
