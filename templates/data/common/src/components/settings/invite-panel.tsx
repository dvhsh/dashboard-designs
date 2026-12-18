/**
 * @file invite-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Admins make one-time invite links and revoke pending ones.
 * @whererun [CLIENT]
 */
"use client";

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
import { SecretOnce } from "./secret-once";
import { useRunAction } from "./use-run-action";

/** A pending invite as the panel lists it. */
export type InviteRow = { id: string; email: string | null; role: string; expiresAt: string };

/** Props: pending invites and the roles an invite may grant. */
export type InvitePanelProps = { invites: InviteRow[]; roles: string[] };

/** The invites section of the settings page. */
export const InvitePanel = ({ invites, roles }: InvitePanelProps) => {
  const run = useRunAction();
  const [link, setLink] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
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
      "Invite created",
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
      {link ? <SecretOnce label="Invite link (works once, for 7 days)" value={link} /> : null}
      {sent ? <p className="text-sm">{sent}</p> : null}
      <form onSubmit={create} className="flex flex-col gap-3">
        <Field name="email" label="Email (optional: only this address may use it)" type="email" />
        <Label className="text-foreground flex items-center gap-2">
          <Checkbox name="send" defaultChecked />
          Email the link to that address
        </Label>
        <div className="flex flex-col gap-1">
          <Label htmlFor="invite-role">Role</Label>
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
          Create invite
        </Press>
      </form>
      {invites.length === 0 ? (
        <p className="text-muted-fg text-sm">No pending invites.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {invites.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm">{i.email ?? "Anyone with the link"}</p>
                <p className="text-muted-fg text-sm">
                  {i.role}, expires <time dateTime={i.expiresAt}>{i.expiresAt.slice(0, 10)}</time>
                </p>
              </div>
              <PendingButton
                className="concentric text-danger border px-3 py-1 text-sm"
                pendingLabel="Revoking"
                action={() => run(revokeInviteAction({ id: i.id }), "Invite revoked")}
              >
                Revoke
              </PendingButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
