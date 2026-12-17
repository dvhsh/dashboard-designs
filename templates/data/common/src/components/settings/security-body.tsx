/**
 * @file security-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of security: password, devices and API keys.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { KeyPanel } from "@/components/settings/key-panel";
import { PasskeysPanel } from "@/components/settings/passkeys-panel";
import { PasswordForm } from "@/components/settings/password-form";
import { SessionList } from "@/components/settings/session-list";
import { Card } from "@/components/shared/card";
import { SIGN_IN } from "@/constants/auth";
import { getAuth } from "@/lib/auth/auth";
import { listKeys, listSessions } from "@/lib/auth/forms";
import { canRemove, hasPassword, listPasskeys } from "@/lib/auth/passkeys";
import { heldPermissions } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

/** The request-time part: sessions and keys. */
export const SecurityBody = async () => {
  const actor = await requirePageUser("/settings/security");
  const deps = { auth: await getAuth(), headers: await headers() };
  const [sessions, keys] = await Promise.all([listSessions(deps), listKeys(deps)]);
  const passkeys = SIGN_IN.passkey
    ? await listPasskeys(actor, { auth: deps.auth, db: await getDb() })
    : [];
  const password = actor.kind === "user" && (await hasPassword(deps.auth, actor.id));
  return (
    <>
      {SIGN_IN.password ? (
        <Card>
          <h2 className="font-semibold">Password</h2>
          <PasswordForm />
        </Card>
      ) : null}
      {SIGN_IN.passkey ? (
        <Card>
          <h2 className="font-semibold">Passkeys</h2>
          <PasskeysPanel passkeys={passkeys} removable={canRemove(passkeys.length, password)} />
        </Card>
      ) : null}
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
