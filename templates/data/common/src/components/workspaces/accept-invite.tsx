/**
 * @file accept-invite.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accept a workspace invitation from its link; on success the workspace opens.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { acceptInviteAction } from "@/app/[locale]/(dashboard)/workspaces/actions";
import { PendingButton } from "@/components/shared/pending-button";
import { useText } from "@/i18n/use-text";

/** The accept button; `id` is the invitation from the link. */
export const AcceptInvite = ({ id }: { id: string }) => {
  const t = useTranslations("workspaces");
  const text = useText();
  const [error, setError] = useState<string>();
  return (
    <div className="flex flex-col gap-3">
      <PendingButton
        action={async () => {
          const state = await acceptInviteAction(id);
          if (state.error) setError(state.error);
          else window.location.assign("/projects");
        }}
      >
        {t("accept")}
      </PendingButton>
      {error ? <p className="text-danger text-sm">{text(error)}</p> : null}
    </div>
  );
};
