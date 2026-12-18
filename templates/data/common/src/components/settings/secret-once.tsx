/**
 * @file secret-once.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A secret shown once, in code, with a Copy button.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { Press } from "@/components/shared/motion/press";
import { toast } from "@/lib/feedback/toast-store";

/** Shows `value` with a warning that it will not be shown again, and copies it on request. */
export const SecretOnce = ({ label, value }: { label: string; value: string }) => {
  const t = useTranslations("settings");
  return (
    <div className="surface-2 concentric flex flex-col gap-2 p-3">
      <p className="text-sm font-medium">{t("secretOnce", { label })}</p>
      <code className="text-sm break-all">{value}</code>
      <Press
        className="concentric self-start border px-3 py-1 text-sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            toast(t("copied"));
          } catch {
            toast(t("copyFailed"), { kind: "error" });
          }
        }}
      >
        {t("copy")}
      </Press>
    </div>
  );
};
