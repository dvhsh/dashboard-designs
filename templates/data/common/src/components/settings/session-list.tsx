/**
 * @file session-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The user's signed-in devices, with Sign out on every one but this.
 * @whererun [CLIENT]
 */
"use client";

import { revokeSessionAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { PendingButton } from "@/components/shared/pending-button";
import type { SessionRow } from "@/lib/auth/forms";
import { useRunAction } from "./use-run-action";

/** One row per session; the current one is marked and cannot be signed out here. */
export const SessionList = ({ sessions }: { sessions: SessionRow[] }) => {
  const run = useRunAction();
  return (
    <ul className="flex flex-col gap-3">
      {sessions.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm">{s.userAgent ?? "Unknown device"}</p>
            <p className="text-muted-fg text-sm">
              {s.ip ?? "Unknown IP"}, since{" "}
              <time dateTime={s.createdAt}>{s.createdAt.slice(0, 10)}</time>
            </p>
          </div>
          {s.current ? (
            <span className="text-muted-fg text-sm">This device</span>
          ) : (
            <PendingButton
              className="concentric border px-3 py-1 text-sm"
              pendingLabel="Signing out"
              action={() => run(revokeSessionAction({ id: s.id }), "Signed out")}
            >
              Sign out
            </PendingButton>
          )}
        </li>
      ))}
    </ul>
  );
};
