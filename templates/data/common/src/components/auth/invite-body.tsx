/**
 * @file invite-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of an invite: is the link live?
 * @whererun [SERVER]
 */

import { RegisterForm } from "@/components/auth/register-form";
import type { Search } from "@/components/auth/sign-in-body";
import { Link } from "@/i18n/navigation";
import { checkInvite } from "@/lib/auth/invites";
import { getDb } from "@/lib/db";

/** The form when `?token=` opens a live invite, else why not. The server checks again on submit. */
export const InviteBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  const invite = await checkInvite(value, { db: await getDb() });
  if (invite) return <RegisterForm token={value} email={invite.email} />;
  return (
    <>
      <p>This invite link has expired, was used, or was revoked. Ask for a new one.</p>
      <p className="text-muted-fg text-sm">
        Have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </>
  );
};
