/**
 * @file notification-prefs-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which notification kinds also come by email: one checkbox per kind, and Save.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { savePrefsAction } from "@/app/[locale]/(dashboard)/notifications/actions";
import { SubmitButton } from "@/components/shared/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { NotificationKind } from "@/constants/notifications";
import { announce } from "@/lib/feedback/announce";

/** The form; `prefs` is the saved state. */
export const NotificationPrefsForm = ({ prefs }: { prefs: Record<NotificationKind, boolean> }) => {
  const t = useTranslations("notifications.prefs");
  const [state, submit] = useActionState(savePrefsAction, {});
  const labels: Record<NotificationKind, string> = { invite: t("invite"), system: t("system") };
  useEffect(() => {
    if (state.ok) announce(t("saved"));
  }, [state, t]);
  return (
    <form action={submit} className="flex flex-col gap-3">
      <h2 className="font-semibold">{t("title")}</h2>
      <p className="text-muted-fg text-sm">{t("hint")}</p>
      {(Object.keys(prefs) as NotificationKind[]).map((kind) => (
        <div key={kind} className="flex items-center gap-2">
          <Checkbox id={`pref-${kind}`} name={kind} defaultChecked={prefs[kind]} />
          <Label htmlFor={`pref-${kind}`}>{labels[kind]}</Label>
        </div>
      ))}
      <SubmitButton pendingLabel={t("saving")}>{t("save")}</SubmitButton>
    </form>
  );
};
