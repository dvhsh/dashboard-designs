/**
 * @file backup-codes.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Backup codes, shown once: copy all or download a text file.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { Press } from "@/components/shared/motion/press";
import { PWA_APP } from "@/constants/pwa";
import { toast } from "@/lib/feedback/toast-store";

/**
 * The codes and their two ways out. Each works once, in place of a code from the app.
 * @param props The codes.
 */
export const BackupCodes = ({ codes }: { codes: string[] }) => {
  const t = useTranslations("settings");
  const text = codes.join("\n");
  return (
    <div className="surface-2 concentric flex flex-col gap-2 p-3">
      <p className="text-sm font-medium">{t("backupCodes")}</p>
      <ul className="grid grid-cols-2 gap-1 font-mono text-sm">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Press
          className="concentric border px-3 py-1 text-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              toast(t("copied"));
            } catch {
              toast(t("copyCodesFailed"), { kind: "error" });
            }
          }}
        >
          {t("copy")}
        </Press>
        <Press
          className="concentric border px-3 py-1 text-sm"
          onClick={() => {
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain" }));
            link.download = `${PWA_APP.name} backup codes.txt`;
            link.click();
            URL.revokeObjectURL(link.href);
          }}
        >
          {t("download")}
        </Press>
      </div>
    </div>
  );
};
