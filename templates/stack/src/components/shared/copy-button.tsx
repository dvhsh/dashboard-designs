/**
 * @file copy-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A Copy button: puts a value on the clipboard and says "Copied" in a toast (the toaster announces it to screen readers), or that copying failed.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { Press } from "@/components/shared/motion/press";
import { toast } from "@/lib/feedback/toast-store";

/**
 * Copies `value` on press.
 * @param props.value The text to copy.
 * @param props.className Replaces the default small outlined look.
 */
export const CopyButton = ({
  value,
  className = "concentric self-start border px-3 py-1 text-sm",
}: {
  value: string;
  className?: string;
}) => {
  const t = useTranslations("common");
  return (
    <Press
      className={className}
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
  );
};
