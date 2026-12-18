/**
 * @file refresh-action.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The overview page's palette action: "Refresh activity" (Alt R) refetches the
 *   activity list. Renders nothing; it only registers the action while the page is open.
 * @whererun [CLIENT]
 */

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCommandAction } from "@/components/shared/command-actions-provider";
import { queryKeys } from "@/lib/query/keys";

/** Registers "Refresh activity" in the command palette. */
export const RefreshAction = () => {
  const t = useTranslations("overview.activity");
  const client = useQueryClient();
  useCommandAction({
    id: "refresh-activity",
    label: t("refresh"),
    shortcut: "refresh-activity",
    run: () => void client.invalidateQueries({ queryKey: queryKeys.activity() }),
  });
  return null;
};
