/**
 * @file passkeys-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security's passkey list: add one on this device, rename or remove the others.
 * @whererun [CLIENT]
 */
"use client";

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

const KIND: Record<string, string> = {
  multiDevice: "Synced passkey",
  singleDevice: "This device only",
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
  const run = useRunAction();
  const router = useRouter();
  const [error, setError] = useState<string>();

  const add = async () => {
    const { error: failed } = await addPasskey();
    setError(failed);
    if (!failed) {
      toast("Passkey added");
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {passkeys.length === 0 ? <p className="text-muted-fg text-sm">No passkeys yet.</p> : null}
      <ul className="flex flex-col gap-3">
        {passkeys.map((p) => (
          <li key={p.id} className="flex flex-wrap items-end justify-between gap-3">
            <form
              className="flex min-w-0 flex-wrap items-end gap-2"
              action={async (form) => {
                await run(
                  renamePasskeyAction({ id: p.id, name: String(form.get("name") ?? "") }),
                  "Passkey renamed",
                );
              }}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <Label htmlFor={`passkey-${p.id}`} className="text-muted-fg text-sm">
                  {KIND[p.deviceType] ?? "Passkey"}, added{" "}
                  <time dateTime={p.createdAt}>{p.createdAt.slice(0, 10)}</time>
                </Label>
                <Input
                  id={`passkey-${p.id}`}
                  name="name"
                  defaultValue={p.name ?? ""}
                  placeholder="Name this passkey"
                  maxLength={64}
                />
              </div>
              <Press type="submit" className="concentric border px-3 py-1 text-sm">
                Rename
              </Press>
            </form>
            <PendingButton
              disabled={!removable}
              aria-describedby={removable ? undefined : "passkey-last"}
              pendingLabel="Removing"
              action={() => run(removePasskeyAction({ id: p.id }), "Passkey removed")}
              className="concentric border px-3 py-1 text-sm disabled:opacity-50"
            >
              Remove
            </PendingButton>
          </li>
        ))}
      </ul>
      {removable ? null : (
        <p id="passkey-last" className="text-muted-fg text-sm">
          {LAST_METHOD}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <PendingButton
          action={add}
          pendingLabel="Waiting for passkey"
          className="bg-accent text-accent-fg concentric self-start px-4 py-2 text-sm font-medium"
        >
          Add a passkey
        </PendingButton>
        <FormError message={error} />
      </div>
    </div>
  );
};
