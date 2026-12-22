/**
 * @file session-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The user's signed-in devices, with Sign out on every one but this.
 * @whererun [CLIENT]
 */
"use client";

import { useFormatter, useTranslations } from "next-intl";
import { revokeSessionAction, signOutAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { PendingButton } from "@/components/shared/pending-button";
import { useSignOut } from "@/components/shared/use-sign-out";
import { describeDevice, displayIp } from "@/lib/auth/device";
import type { SessionRow } from "@/lib/auth/forms";
import { useRunAction } from "./use-run-action";

/** One row per session; the current one is marked and signs out with a redirect to sign-in. */
export const SessionList = ({ sessions }: { sessions: SessionRow[] }) => {
  const t = useTranslations("settings");
  const signOut = useSignOut(signOutAction);
  const format = useFormatter();
  const run = useRunAction();
  // "Chrome on macOS" from the user agent; the raw agent stays in the tooltip.
  const deviceName = (ua: string | null) => {
    const { browser, os } = describeDevice(ua);
    if (browser && os) return t("sessions.device", { browser, os });
    return browser ?? os ?? t("sessions.unknownDevice");
  };
  return (
    <ul className="flex flex-col gap-3">
      {sessions.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm" title={s.userAgent ?? undefined}>
              {deviceName(s.userAgent)}
            </p>
            <p className="text-muted-fg text-sm">
              {t.rich("sessions.since", {
                ip: displayIp(s.ip) ?? t("sessions.unknownIp"),
                time: () => (
                  <time dateTime={s.createdAt}>
                    {format.dateTime(new Date(s.createdAt), { dateStyle: "medium" })}
                  </time>
                ),
              })}
            </p>
          </div>
          {s.current ? (
            <span className="flex items-center gap-3">
              <span className="text-muted-fg text-sm">{t("sessions.thisDevice")}</span>
              <PendingButton
                className="concentric border px-3 py-1 text-sm"
                pendingLabel={t("sessions.signingOut")}
                action={signOut}
              >
                {t("sessions.signOut")}
              </PendingButton>
            </span>
          ) : (
            <PendingButton
              className="concentric border px-3 py-1 text-sm"
              pendingLabel={t("sessions.signingOut")}
              action={() => run(revokeSessionAction({ id: s.id }), "settings.sessions.signedOut")}
            >
              {t("sessions.signOut")}
            </PendingButton>
          )}
        </li>
      ))}
    </ul>
  );
};
