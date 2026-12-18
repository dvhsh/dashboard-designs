/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workspace actions: switch and create workspaces, manage members and invitations, accept an invitation, and the projects sample. better-auth's organization plugin checks each role.
 * @whererun [SERVER]
 */

"use server";

import { headers } from "next/headers";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { reportError } from "@/lib/observability/report-error";
import { createProject } from "@/lib/projects/projects";
import { acceptWorkspaceInvite, inviteMember } from "@/lib/workspaces/invites";
import { setMemberRole } from "@/lib/workspaces/roles";
import type { WorkspaceState } from "@/lib/workspaces/state";

const ctx = async () => ({ auth: await getAuth(), headers: await headers() });

/** Runs one plugin call; a refusal becomes a message instead of a crash. */
const attempt = async (work: () => Promise<unknown>): Promise<WorkspaceState> => {
  try {
    await work();
    return { ok: true };
  } catch (error) {
    reportError("warn", error, { area: "workspaces" });
    return { error: "workspaces.errors.refused" };
  }
};

const slugOf = (name: string): string =>
  `${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "workspace"
  }-${crypto.randomUUID().slice(0, 6)}`;

/** Makes `orgId` the session's active workspace. */
export const setActiveWorkspaceAction = async (orgId: string): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  return attempt(() =>
    auth.api.setActiveOrganization({ body: { organizationId: orgId }, headers: h }),
  );
};

/** Creates a workspace the caller owns, and makes it active. */
export const createWorkspaceAction = async (
  _: WorkspaceState,
  form: FormData,
): Promise<WorkspaceState> => {
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 60) return { error: "workspaces.errors.name" };
  const { auth, headers: h } = await ctx();
  return attempt(async () => {
    const org = await auth.api.createOrganization({
      body: { name, slug: slugOf(name) },
      headers: h,
    });
    await auth.api.setActiveOrganization({ body: { organizationId: org?.id }, headers: h });
  });
};

/** Renames the active workspace. */
export const renameWorkspaceAction = async (
  _: WorkspaceState,
  form: FormData,
): Promise<WorkspaceState> => {
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 60) return { error: "workspaces.errors.name" };
  const { auth, headers: h } = await ctx();
  return attempt(() => auth.api.updateOrganization({ body: { data: { name } }, headers: h }));
};

/** Invites an existing account to the active workspace with a role. */
export const inviteMemberAction = async (
  _: WorkspaceState,
  form: FormData,
): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  const actor = await actorFrom(h, auth);
  if (!actor) return { error: "errors.UNAUTHORIZED" };
  return inviteMember(
    actor,
    { email: String(form.get("email") ?? ""), role: String(form.get("role") ?? "member") },
    { auth, headers: h },
  );
};

/** Cancels a pending invitation. */
export const cancelInviteAction = async (invitationId: string): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  return attempt(() => auth.api.cancelInvitation({ body: { invitationId }, headers: h }));
};

/** Changes a member's role; only an owner touches ownership, and the last owner stays. */
export const setMemberRoleAction = async (
  memberId: string,
  role: string,
): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  const actor = await actorFrom(h, auth);
  if (!actor) return { error: "errors.UNAUTHORIZED" };
  return setMemberRole(actor, memberId, role, { auth, headers: h });
};

/** Removes a member. */
export const removeMemberAction = async (memberIdOrEmail: string): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  return attempt(() => auth.api.removeMember({ body: { memberIdOrEmail }, headers: h }));
};

/** Leaves the active workspace. */
export const leaveWorkspaceAction = async (orgId: string): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  return attempt(() => auth.api.leaveOrganization({ body: { organizationId: orgId }, headers: h }));
};

/** Accepts the invitation in the link. */
export const acceptInviteAction = async (id: string): Promise<WorkspaceState> => {
  const result = await acceptWorkspaceInvite(id, await ctx());
  return result.ok ? { ok: true } : { error: result.error };
};

/** Creates a project in the active workspace. */
export const createProjectAction = async (
  _: WorkspaceState,
  form: FormData,
): Promise<WorkspaceState> => {
  const { auth, headers: h } = await ctx();
  const actor = await actorFrom(h, auth);
  if (!actor) return { error: "errors.UNAUTHORIZED" };
  try {
    await createProject(actor, String(form.get("name") ?? ""), { auth, db: await getDb() });
    return { ok: true };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    reportError("error", error, { area: "workspaces", step: "project" });
    return { error: "workspaces.errors.refused" };
  }
};
