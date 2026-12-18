/**
 * @file key-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Make, list and revoke API keys. A new key's secret is shown once.
 * @whererun [CLIENT]
 */
"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { createKeyAction, revokeKeyAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { Field } from "@/components/shared/field";
import { Press } from "@/components/shared/motion/press";
import { PendingButton } from "@/components/shared/pending-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { KeyRow } from "@/lib/auth/forms";
import type { Permission } from "@/lib/auth/permissions";
import { SecretOnce } from "./secret-once";
import { useRunAction } from "./use-run-action";

/** Props: the user's keys and the permissions they may give a key. */
export type KeyPanelProps = { keys: KeyRow[]; permissions: Permission[] };

/** The API keys section of the security page. */
export const KeyPanel = ({ keys, permissions }: KeyPanelProps) => {
  const t = useTranslations("settings");
  const format = useFormatter();
  const run = useRunAction();
  const [secret, setSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const made = await run(
      createKeyAction({
        name: String(data.get("name") ?? ""),
        permissions: data.getAll("permissions").map(String),
      }),
      "settings.key.created",
    );
    setBusy(false);
    if (made) {
      setSecret(made.key);
      form.reset();
    }
  };
  return (
    <div className="flex flex-col gap-4">
      {secret ? <SecretOnce label={t("key.new")} value={secret} /> : null}
      <form onSubmit={create} className="flex flex-col gap-3">
        <Field
          name="name"
          label={t("key.name")}
          required
          maxLength={64}
          placeholder={t("key.namePlaceholder")}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="text-muted-fg text-sm">{t("key.may")}</legend>
          {permissions.map((p) => (
            <Label key={p} className="text-foreground flex items-center gap-2">
              <Checkbox name="permissions" value={p} />
              <code>{p}</code>
            </Label>
          ))}
        </fieldset>
        <Press
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="bg-accent text-accent-fg concentric self-start px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {t("key.create")}
        </Press>
      </form>
      {keys.length === 0 ? (
        <p className="text-muted-fg text-sm">{t("key.none")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm">{k.name ?? t("key.unnamed")}</p>
                <p className="text-muted-fg text-sm">
                  {t.rich("key.made", {
                    code: () => <code>{k.start ?? "dk_"}…</code>,
                    time: () => (
                      <time dateTime={k.createdAt}>
                        {format.dateTime(new Date(k.createdAt), { dateStyle: "medium" })}
                      </time>
                    ),
                  })}
                </p>
              </div>
              {k.enabled ? (
                <PendingButton
                  className="concentric text-danger border px-3 py-1 text-sm"
                  pendingLabel={t("revoking")}
                  action={() => run(revokeKeyAction({ id: k.id }), "settings.key.revoked")}
                >
                  {t("revoke")}
                </PendingButton>
              ) : (
                <span className="text-muted-fg text-sm">{t("revoked")}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
