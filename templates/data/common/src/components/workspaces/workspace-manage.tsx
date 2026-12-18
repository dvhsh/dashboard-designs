/**
 * @file workspace-manage.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workspace settings controls: rename, members with their roles, invitations, and leave. Owners and admins manage; everyone can leave (not the last owner: the server refuses).
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import {
  cancelInviteAction,
  inviteMemberAction,
  leaveWorkspaceAction,
  removeMemberAction,
  renameWorkspaceAction,
  setMemberRoleAction,
} from "@/app/[locale]/(dashboard)/workspaces/actions";
import { Card } from "@/components/shared/card";
import { Press } from "@/components/shared/motion/press";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useText } from "@/i18n/use-text";
import { announce } from "@/lib/feedback/announce";
import type { WorkspaceState } from "@/lib/workspaces/state";

type Member = { id: string; name: string; email: string; role: string };
type Invitation = { id: string; email: string; role: string };

/** Props from WorkspaceBody. */
export type WorkspaceManageProps = {
  orgId: string;
  name: string;
  manager: boolean;
  meId: string;
  members: Member[];
  invitations: Invitation[];
};

/** The settings controls. */
export const WorkspaceManage = ({
  orgId,
  name,
  manager,
  meId,
  members,
  invitations,
}: WorkspaceManageProps) => {
  const t = useTranslations("workspaces");
  const text = useText();
  const [error, setError] = useState<string>();
  const [renamed, rename] = useActionState(renameWorkspaceAction, {});
  const [invited, invite] = useActionState(inviteMemberAction, {});
  const roles = { owner: t("roles.owner"), admin: t("roles.admin"), member: t("roles.member") };

  // Server changes show after a reload; errors stay on the page.
  const run = async (work: Promise<WorkspaceState>) => {
    const state = await work;
    if (state.error) setError(state.error);
    else window.location.reload();
  };
  useEffect(() => {
    if (renamed.ok || invited.ok) {
      announce(t("saved"));
      window.location.reload();
    }
  }, [renamed, invited, t]);

  return (
    <>
      <Card>
        <h2 className="font-semibold">{name}</h2>
        {manager ? (
          <form action={rename} className="flex flex-col gap-2">
            <Label htmlFor="ws-name">{t("rename")}</Label>
            <Input id="ws-name" name="name" defaultValue={name} required maxLength={60} />
            <SubmitButton pendingLabel={t("saving")}>{t("save")}</SubmitButton>
          </form>
        ) : null}
        {error || renamed.error ? (
          <p className="text-danger text-sm">{text(error ?? renamed.error)}</p>
        ) : null}
      </Card>
      <Card>
        <h2 className="font-semibold">{t("members")}</h2>
        <ul className="flex flex-col gap-2">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">
                {m.name} · {m.email}
              </span>
              {manager && m.id !== meId ? (
                <>
                  <Select
                    aria-label={t("roleOf", { name: m.name })}
                    defaultValue={m.role}
                    onChange={(e) => void run(setMemberRoleAction(m.id, e.target.value))}
                  >
                    {(Object.keys(roles) as (keyof typeof roles)[]).map((r) => (
                      <option key={r} value={r}>
                        {roles[r]}
                      </option>
                    ))}
                  </Select>
                  <Press className="text-danger" onClick={() => void run(removeMemberAction(m.id))}>
                    {t("remove")}
                  </Press>
                </>
              ) : (
                <span className="text-muted-fg">
                  {roles[m.role as keyof typeof roles] ?? m.role}
                </span>
              )}
            </li>
          ))}
        </ul>
        <Press
          className="concentric border-danger text-danger self-start border px-3 py-1 text-sm"
          onClick={() => void run(leaveWorkspaceAction(orgId))}
        >
          {t("leave")}
        </Press>
      </Card>
      {manager ? (
        <Card>
          <h2 className="font-semibold">{t("invite")}</h2>
          <form action={invite} className="flex flex-col gap-2">
            <Label htmlFor="ws-email">{t("email")}</Label>
            <Input id="ws-email" name="email" type="email" required />
            <Label htmlFor="ws-role">{t("role")}</Label>
            <Select id="ws-role" name="role" defaultValue="member">
              <option value="member">{roles.member}</option>
              <option value="admin">{roles.admin}</option>
            </Select>
            {invited.error ? <p className="text-danger text-sm">{text(invited.error)}</p> : null}
            <SubmitButton pendingLabel={t("saving")}>{t("send")}</SubmitButton>
          </form>
          {invitations.length > 0 ? (
            <ul className="flex flex-col gap-1 text-sm">
              {invitations.map((i) => (
                <li key={i.id} className="flex items-center gap-2">
                  <span className="flex-1">
                    {i.email} · {roles[i.role as keyof typeof roles] ?? i.role}
                  </span>
                  <Press
                    className="text-muted-fg"
                    onClick={() => void run(cancelInviteAction(i.id))}
                  >
                    {t("cancel")}
                  </Press>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}
    </>
  );
};
