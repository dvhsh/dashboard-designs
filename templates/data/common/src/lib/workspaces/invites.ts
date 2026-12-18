/**
 * @file invites.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accepting a workspace invitation: only the account it was sent to, and the workspace becomes the active one.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { reportError } from "@/lib/observability/report-error";
import { requireMember } from "@/lib/workspaces/membership";

/** The answer: the joined workspace, or a message key. */
export type AcceptResult = { ok: true; orgId: string } | { ok: false; error: string };

/**
 * Accepts an invitation for the signed-in caller.
 * @param id The invitation id from the link.
 * @param deps Auth and the caller's request headers.
 */
export const acceptWorkspaceInvite = async (
  id: string,
  { auth, headers }: { auth: Auth; headers: Headers },
): Promise<AcceptResult> => {
  const session = await auth.api.getSession({ headers });
  if (!session) return { ok: false, error: "errors.UNAUTHORIZED" };
  const ctx = await auth.$context;
  const invite = await ctx.adapter.findOne<{
    email: string;
    organizationId: string;
    status: string;
  }>({
    model: "invitation",
    where: [{ field: "id", value: id }],
  });
  if (!invite || invite.status !== "pending")
    return { ok: false, error: "account.errors.linkInvalid" };
  if (invite.email.toLowerCase() !== session.user.email.toLowerCase())
    return { ok: false, error: "workspaces.errors.otherEmail" };
  try {
    await auth.api.acceptInvitation({ body: { invitationId: id }, headers });
    await auth.api.setActiveOrganization({
      body: { organizationId: invite.organizationId },
      headers,
    });
  } catch (error) {
    reportError("warn", error, { area: "workspaces", step: "accept" });
    return { ok: false, error: "account.errors.linkInvalid" };
  }
  return { ok: true, orgId: invite.organizationId };
};

/**
 * Invites an existing account to the active workspace. Sign-up is invite-only, so an address
 * with no account could never accept: it is refused with a message that says so.
 * @param actor The caller (owner or admin).
 * @param invite The address and role.
 * @param deps Auth and the caller's request headers.
 */
export const inviteMember = async (
  actor: Actor,
  { email, role }: { email: string; role: string },
  { auth, headers }: { auth: Auth; headers: Headers },
): Promise<{ ok?: boolean; error?: string }> => {
  const address = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return { error: "errors.fieldEmail" };
  if (!["member", "admin"].includes(role)) return { error: "workspaces.errors.refused" };
  try {
    await requireMember(actor, { auth }, ["owner", "admin"]);
    const ctx = await auth.$context;
    if (!(await ctx.internalAdapter.findUserByEmail(address)))
      return { error: "workspaces.errors.noAccount" };
    await auth.api.createInvitation({
      body: { email: address, role: role as "member" | "admin" },
      headers,
    });
    return { ok: true };
  } catch (error) {
    reportError("warn", error, { area: "workspaces", step: "invite" });
    return { error: "workspaces.errors.refused" };
  }
};
