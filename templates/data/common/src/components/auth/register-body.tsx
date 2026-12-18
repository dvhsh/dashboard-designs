/**
 * @file register-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of register: who may make an account right now.
 * @whererun [SERVER]
 */

import { RegisterForm } from "@/components/auth/register-form";
import { localeRedirect } from "@/i18n/redirect";
import { getAuth } from "@/lib/auth/auth";
import { signupMode } from "@/lib/auth/invites";
import { signedIn } from "@/lib/auth/request-deps";
import { getDb } from "@/lib/db";

/** The request-time part: who may register right now. */
export const RegisterBody = async () => {
  if (await signedIn()) await localeRedirect("/overview");
  const mode = await signupMode({ auth: await getAuth(), db: await getDb() });
  if (mode === "invite")
    return <p>Accounts are by invite only. Ask an admin for an invite link.</p>;
  return (
    <>
      {mode === "bootstrap" ? (
        <p className="text-muted-fg text-sm">This is the first account, so it becomes the admin.</p>
      ) : null}
      <RegisterForm />
    </>
  );
};
