/**
 * @file security-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of security: password, devices and API keys.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { KeyPanel } from "@/components/settings/key-panel";
import { PasskeysPanel } from "@/components/settings/passkeys-panel";
import { PasswordForm } from "@/components/settings/password-form";
import { SessionList } from "@/components/settings/session-list";
import { TwoFactorPanel } from "@/components/settings/two-factor-panel";
import { Card } from "@/components/shared/card";
import { SIGN_IN, totpRequired } from "@/constants/auth";
import { getAuth } from "@/lib/auth/auth";
import { listKeys, listSessions } from "@/lib/auth/forms";
import { canRemove, hasPassword, listPasskeys } from "@/lib/auth/passkeys";
import { heldPermissions } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

/** The request-time part: sessions and keys. */
export const SecurityBody = async () => {
  const t = await getTranslations("settings");
  const actor = await requirePageUser("/settings/security");
  const deps = { auth: await getAuth(), headers: await headers() };
  const [sessions, keys] = await Promise.all([listSessions(deps), listKeys(deps)]);
  const passkeys = SIGN_IN.passkey
    ? await listPasskeys(actor, { auth: deps.auth, db: await getDb() })
    : [];
  const password = actor.kind === "user" && (await hasPassword(deps.auth, actor.id));
  const session = SIGN_IN.totp ? await deps.auth.api.getSession({ headers: deps.headers }) : null;
  const totpOn = Boolean(session?.user.twoFactorEnabled);
  return (
    <>
      {SIGN_IN.password ? (
        <Card>
          <h2 className="font-semibold">{t("sections.password")}</h2>
          <PasswordForm />
        </Card>
      ) : null}
      {SIGN_IN.passkey ? (
        <Card>
          <h2 className="font-semibold">{t("sections.passkeys")}</h2>
          <PasskeysPanel passkeys={passkeys} removable={canRemove(passkeys.length, password)} />
        </Card>
      ) : null}
      {SIGN_IN.totp && password ? (
        <Card>
          <h2 className="font-semibold">{t("sections.twoFactor")}</h2>
          <TwoFactorPanel enabled={totpOn} required={totpRequired(SIGN_IN.totp, actor.role)} />
        </Card>
      ) : null}
      <Card>
        <h2 className="font-semibold">{t("sections.devices")}</h2>
        <SessionList sessions={sessions} />
      </Card>
      <Card>
        <h2 className="font-semibold">{t("sections.keys")}</h2>
        <KeyPanel keys={keys} permissions={heldPermissions(actor)} />
      </Card>
    </>
  );
};
