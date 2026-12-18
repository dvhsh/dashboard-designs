/**
 * @file passkeys-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security's passkey list: add one on this device, rename or remove the others.
 * @whererun [CLIENT]
 */
"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import {
  removePasskeyAction,
  renamePasskeyAction,
} from "@/app/[locale]/(dashboard)/settings/actions";
import { FormError } from "@/components/shared/form-error";
import { Press } from "@/components/shared/motion/press";
import { PendingButton } from "@/components/shared/pending-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LAST_METHOD } from "@/constants/auth";
import { useRouter } from "@/i18n/navigation";
import { addPasskey } from "@/lib/auth/client";
import type { PasskeyRow } from "@/lib/auth/passkeys";
import { toast } from "@/lib/feedback/toast-store";
import { useRunAction } from "./use-run-action";

/** Message keys (in `settings.passkey`) for better-auth's device types. */
const KIND: Record<string, "synced" | "thisDevice"> = {
  multiDevice: "synced",
  singleDevice: "thisDevice",
};

/**
 * The passkeys, oldest first.
 * @param props The rows, and whether one may be removed (false for the last way in).
 */
export const PasskeysPanel = ({
  passkeys,
  removable,
}: {
  passkeys: PasskeyRow[];
  removable: boolean;
}) => {
  const t = useTranslations("settings");
  const tr = useTranslations();
  const format = useFormatter();
  const run = useRunAction();
  const router = useRouter();
  const [error, setError] = useState<string>();

  const add = async () => {
    const { error: failed } = await addPasskey();
    setError(failed);
    if (!failed) {
      toast(t("passkey.addedToast"));
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {passkeys.length === 0 ? <p className="text-muted-fg text-sm">{t("passkey.none")}</p> : null}
      <ul className="flex flex-col gap-3">
        {passkeys.map((p) => (
          <li key={p.id} className="flex flex-wrap items-end justify-between gap-3">
            <form
              className="flex min-w-0 flex-wrap items-end gap-2"
              action={async (form) => {
                await run(
                  renamePasskeyAction({ id: p.id, name: String(form.get("name") ?? "") }),
                  "settings.passkey.renamed",
                );
              }}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <Label htmlFor={`passkey-${p.id}`} className="text-muted-fg text-sm">
                  {t.rich("passkey.added", {
                    kind: t(`passkey.${KIND[p.deviceType] ?? "generic"}`),
                    time: () => (
                      <time dateTime={p.createdAt}>
                        {format.dateTime(new Date(p.createdAt), { dateStyle: "medium" })}
                      </time>
                    ),
                  })}
                </Label>
                <Input
                  id={`passkey-${p.id}`}
                  name="name"
                  defaultValue={p.name ?? ""}
                  placeholder={t("passkey.namePlaceholder")}
                  maxLength={64}
                />
              </div>
              <Press type="submit" className="concentric border px-3 py-1 text-sm">
                {t("passkey.rename")}
              </Press>
            </form>
            <PendingButton
              disabled={!removable}
              aria-describedby={removable ? undefined : "passkey-last"}
              pendingLabel={t("passkey.removing")}
              action={() => run(removePasskeyAction({ id: p.id }), "settings.passkey.removed")}
              className="concentric border px-3 py-1 text-sm disabled:opacity-50"
            >
              {t("passkey.remove")}
            </PendingButton>
          </li>
        ))}
      </ul>
      {removable ? null : (
        <p id="passkey-last" className="text-muted-fg text-sm">
          {tr(LAST_METHOD)}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <PendingButton
          action={add}
          pendingLabel={t("passkey.waiting")}
          className="bg-accent text-accent-fg concentric self-start px-4 py-2 text-sm font-medium"
        >
          {t("passkey.add")}
        </PendingButton>
        <FormError message={error} />
      </div>
    </div>
  );
};
