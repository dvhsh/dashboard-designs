/**
 * @file membership.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which workspace a request acts in, and with what role: only the session's active workspace, and only while the person is still a member of it.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { AppError } from "@/lib/errors";

/** A workspace role. */
export type WorkspaceRole = "owner" | "admin" | "member";

/**
 * The active workspace and the caller's role in it.
 * @param actor The caller.
 * @param deps Auth.
 * @param roles Roles allowed; any member by default.
 * @throws AppError FORBIDDEN with no active workspace, no membership, or a role not allowed.
 */
export const requireMember = async (
  actor: Actor,
  { auth }: { auth: Auth },
  roles?: WorkspaceRole[],
): Promise<{ orgId: string; role: WorkspaceRole }> => {
  const orgId = actor.kind === "user" ? actor.orgId : null;
  if (!orgId) throw new AppError("FORBIDDEN", "workspaces.errors.noWorkspace");
  const ctx = await auth.$context;
  const member = await ctx.adapter.findOne<{ role: string }>({
    model: "member",
    where: [
      { field: "organizationId", value: orgId },
      { field: "userId", value: actor.kind === "user" ? actor.id : "" },
    ],
  });
  // A member's role may be a comma list; the strongest counts.
  const held = String(member?.role ?? "")
    .split(",")
    .map((r) => r.trim());
  const role = (["owner", "admin", "member"] as const).find((r) => held.includes(r));
  if (!role) throw new AppError("FORBIDDEN", "workspaces.errors.notMember");
  if (roles && !roles.includes(role)) throw new AppError("FORBIDDEN");
  return { orgId, role };
};
