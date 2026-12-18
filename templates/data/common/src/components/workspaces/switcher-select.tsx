/**
 * @file switcher-select.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The switcher's controls: a native select of workspaces (switching reloads, so every page reads the new one) and a small form to create one.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useId, useState } from "react";
import {
  createWorkspaceAction,
  setActiveWorkspaceAction,
} from "@/app/[locale]/(dashboard)/workspaces/actions";
import { Press } from "@/components/shared/motion/press";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useText } from "@/i18n/use-text";

/** Props: the workspaces and the active one's id ("" for none). */
export type SwitcherSelectProps = { workspaces: { id: string; name: string }[]; active: string };

/** The select and the create form. */
export const SwitcherSelect = ({ workspaces, active }: SwitcherSelectProps) => {
  const t = useTranslations("workspaces");
  const text = useText();
  const id = useId();
  const [creating, setCreating] = useState(false);
  const [switchError, setSwitchError] = useState<string>();
  const [state, create] = useActionState(createWorkspaceAction, {});
  useEffect(() => {
    if (state.ok) window.location.reload();
  }, [state]);

  return (
    <div className="flex flex-col gap-1">
      {workspaces.length > 0 ? (
        <>
          <Label htmlFor={`${id}-ws`} className="sr-only">
            {t("switch")}
          </Label>
          <Select
            id={`${id}-ws`}
            value={active}
            onChange={async (e) => {
              const state = await setActiveWorkspaceAction(e.target.value).catch(() => ({
                error: "workspaces.errors.refused",
              }));
              if (state.error) setSwitchError(state.error);
              else window.location.reload();
            }}
          >
            {active ? null : <option value="">{t("none")}</option>}
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </>
      ) : null}
      {switchError ? <p className="text-danger">{text(switchError)}</p> : null}
      {creating ? (
        <form action={create} className="flex flex-col gap-1">
          <Label htmlFor={`${id}-name`}>{t("newName")}</Label>
          <Input id={`${id}-name`} name="name" required maxLength={60} />
          {state.error ? <p className="text-danger">{text(state.error)}</p> : null}
          <Press type="submit" className="concentric self-start border px-2 py-px">
            {t("create")}
          </Press>
        </form>
      ) : (
        <Press className="text-muted-fg self-start" onClick={() => setCreating(true)}>
          {t("new")}
        </Press>
      )}
    </div>
  );
};
