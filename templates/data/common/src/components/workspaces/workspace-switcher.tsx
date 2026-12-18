/**
 * @file workspace-switcher.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The workspace switcher in the app shell. It loads its list in the browser after the page shows, so no page render (and no prerendered shell) waits on a session or database read.
 * @whererun [CLIENT]
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { SwitcherSelect } from "@/components/workspaces/switcher-select";
import { Link } from "@/i18n/navigation";
import type { WorkspaceList } from "@/lib/workspaces/list";

const fetchWorkspaces = async ({
  signal,
}: {
  signal: AbortSignal;
}): Promise<WorkspaceList | null> => {
  const res = await fetch("/api/workspaces", { signal });
  return res.ok ? ((await res.json()) as WorkspaceList | null) : null;
};

/** The switcher; nothing until the list arrives, and nothing when signed out. */
export const WorkspaceSwitcher = () => {
  const t = useTranslations("workspaces");
  const { data } = useQuery({
    queryKey: ["workspaces"],
    queryFn: fetchWorkspaces,
    staleTime: 60_000,
  });
  if (!data) return null;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <SwitcherSelect workspaces={data.workspaces} active={data.active} />
      {data.active ? <Link href="/projects">{t("projects")}</Link> : null}
    </div>
  );
};
