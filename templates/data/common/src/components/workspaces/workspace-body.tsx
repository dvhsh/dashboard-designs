/**
 * @file workspace-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of /settings/workspace: the active workspace, its members and pending invitations, with controls for owners and admins.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/shared/card";
import { WorkspaceManage } from "@/components/workspaces/workspace-manage";
import { getAuth } from "@/lib/auth/auth";
import { requirePageUser } from "@/lib/auth/session";

/** The body. */
export const WorkspaceBody = async () => {
  const actor = await requirePageUser("/settings/workspace");
  const t = await getTranslations("workspaces");
  const auth = await getAuth();
  const h = await headers();
  const org = actor.orgId
    ? await auth.api.getFullOrganization({ headers: h }).catch(() => null) // gone or not a member: show "choose a workspace"
    : null;
  if (!org)
    return (
      <Card>
        <p className="text-sm">{t("errors.noWorkspace")}</p>
      </Card>
    );
  const me = org.members.find((m) => m.userId === actor.id);
  const manager = Boolean(me && ["owner", "admin"].some((r) => me.role.split(",").includes(r)));
  return (
    <WorkspaceManage
      orgId={org.id}
      name={org.name}
      manager={manager}
      meId={me?.id ?? ""}
      members={org.members.map((m) => ({
        id: m.id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
      }))}
      invitations={(org.invitations ?? [])
        .filter((i) => i.status === "pending")
        .map((i) => ({ id: i.id, email: i.email, role: i.role }))}
    />
  );
};
