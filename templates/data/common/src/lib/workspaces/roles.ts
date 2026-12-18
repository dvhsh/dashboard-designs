/**
 * @file roles.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Changing a member's role: owners and admins manage members, only an owner hands out or takes away ownership, and the last owner cannot step down.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { reportError } from "@/lib/observability/report-error";
import { requireMember, type WorkspaceRole } from "@/lib/workspaces/membership";
import type { WorkspaceState } from "@/lib/workspaces/state";

const ROLES: WorkspaceRole[] = ["owner", "admin", "member"];
const holds = (roles: string, role: WorkspaceRole) =>
  roles
    .split(",")
    .map((r) => r.trim())
    .includes(role);

/**
 * Sets one member's role in the active workspace.
 * @param actor The caller.
 * @param memberId The member row's id.
 * @param role The new role.
 * @param deps Auth and the caller's request headers.
 */
export const setMemberRole = async (
  actor: Actor,
  memberId: string,
  role: string,
  { auth, headers }: { auth: Auth; headers: Headers },
): Promise<WorkspaceState> => {
  if (!ROLES.includes(role as WorkspaceRole)) return { error: "workspaces.errors.refused" };
  try {
    const me = await requireMember(actor, { auth }, ["owner", "admin"]);
    const ctx = await auth.$context;
    const members = await ctx.adapter.findMany<{ id: string; role: string }>({
      model: "member",
      where: [{ field: "organizationId", value: me.orgId }],
    });
    const target = members.find((m) => m.id === memberId);
    if (!target) return { error: "workspaces.errors.refused" };
    const touchesOwner = role === "owner" || holds(target.role, "owner");
    if (touchesOwner && me.role !== "owner") return { error: "workspaces.errors.refused" };
    if (
      holds(target.role, "owner") &&
      role !== "owner" &&
      members.filter((m) => holds(m.role, "owner")).length <= 1
    )
      return { error: "workspaces.errors.lastOwner" };
    await auth.api.updateMemberRole({ body: { memberId, role: role as WorkspaceRole }, headers });
    return { ok: true };
  } catch (error) {
    reportError("warn", error, { area: "workspaces", step: "role" });
    return { error: "workspaces.errors.refused" };
  }
};
