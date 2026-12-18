/**
 * @file project-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Add a project to the active workspace.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { createProjectAction } from "@/app/[locale]/(dashboard)/workspaces/actions";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";

/** The form. */
export const ProjectForm = () => {
  const t = useTranslations("workspaces");
  const text = useText();
  const [state, submit] = useActionState(createProjectAction, {});
  useEffect(() => {
    if (state.ok) window.location.reload();
  }, [state]);
  return (
    <form action={submit} className="flex flex-col gap-2">
      <Label htmlFor="project-name">{t("projectName")}</Label>
      <Input id="project-name" name="name" required maxLength={80} />
      {state.error ? <p className="text-danger text-sm">{text(state.error)}</p> : null}
      <SubmitButton pendingLabel={t("saving")}>{t("addProject")}</SubmitButton>
    </form>
  );
};
