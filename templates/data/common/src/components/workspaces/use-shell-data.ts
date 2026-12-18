/**
 * @file use-shell-data.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app shell's per-person data (workspaces, the active one, who is signed in), read once in the browser after the page shows and shared by the switcher and the account menu.
 * @whererun [CLIENT]
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import type { WorkspaceList } from "@/lib/workspaces/list";

const fetchShellData = async ({
  signal,
}: {
  signal: AbortSignal;
}): Promise<WorkspaceList | null> => {
  const res = await fetch("/api/workspaces", { signal });
  return res.ok ? ((await res.json()) as WorkspaceList | null) : null;
};

/** The shell data; `undefined` while loading, null when signed out. One request for every reader. */
export const useShellData = () =>
  useQuery({ queryKey: ["workspaces"], queryFn: fetchShellData, staleTime: 60_000 }).data;
