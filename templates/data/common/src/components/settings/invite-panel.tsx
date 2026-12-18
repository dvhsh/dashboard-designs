/**
 * @file invite-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Admins make one-time invite links and revoke pending ones.
 * @whererun [CLIENT]
 */
"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import {
  createInviteAction,
  revokeInviteAction,
} from "@/app/[locale]/(dashboard)/settings/actions";
import { Field } from "@/components/shared/field";
import { Press } from "@/components/shared/motion/press";
import { PendingButton } from "@/components/shared/pending-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useText } from "@/i18n/use-text";
import { SecretOnce } from "./secret-once";
import { useRunAction } from "./use-run-action";

/** A pending invite as the panel lists it. */
export type InviteRow = { id: string; email: string | null; role: string; expiresAt: string };

/** Props: pending invites and the roles an invite may grant. */
export type InvitePanelProps = { invites: InviteRow[]; roles: string[] };

/** The invites section of the settings page. */
export const InvitePanel = ({ invites, roles }: InvitePanelProps) => {
  const t = useTranslations("settings");
  const text = useText();
  const format = useFormatter();
  const run = useRunAction();
  const [link, setLink] = useState<string | null>(null);
  const [sent, setSent] = useState<{ key: string; to: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const made = await run(
      createInviteAction({
        role: String(data.get("role")),
        email: String(data.get("email") ?? ""),
        send: data.get("send") === "on",
      }),
      "settings.invite.created",
    );
    setBusy(false);
    if (made) {
      setLink(made.link);
      setSent(made.sent);
      form.reset();
    }
  };
  return (
    <div className="flex flex-col gap-4">
      {link ? <SecretOnce label={t("invite.link")} value={link} /> : null}
      {sent ? <p className="text-sm">{text(sent.key, { to: sent.to })}</p> : null}
      <form onSubmit={create} className="flex flex-col gap-3">
        <Field name="email" label={t("invite.email")} type="email" />
        <Label className="text-foreground flex items-center gap-2">
          <Checkbox name="send" defaultChecked />
          {t("invite.send")}
        </Label>
        <div className="flex flex-col gap-1">
          <Label htmlFor="invite-role">{t("invite.role")}</Label>
          <Select id="invite-role" name="role">
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </div>
        <Press
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="bg-accent text-accent-fg concentric self-start px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {t("invite.create")}
        </Press>
      </form>
      {invites.length === 0 ? (
        <p className="text-muted-fg text-sm">{t("invite.none")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {invites.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm">{i.email ?? t("invite.anyone")}</p>
                <p className="text-muted-fg text-sm">
                  {t.rich("invite.expires", {
                    role: i.role,
                    time: () => (
                      <time dateTime={i.expiresAt}>
                        {format.dateTime(new Date(i.expiresAt), { dateStyle: "medium" })}
                      </time>
                    ),
                  })}
                </p>
              </div>
              <PendingButton
                className="concentric text-danger border px-3 py-1 text-sm"
                pendingLabel={t("revoking")}
                action={() => run(revokeInviteAction({ id: i.id }), "settings.invite.revoked")}
              >
                {t("revoke")}
              </PendingButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
