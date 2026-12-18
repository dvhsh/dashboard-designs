/**
 * @file workspace-switcher.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The workspace switcher in the app shell. It loads its list in the browser after the page shows, so no page render (and no prerendered shell) waits on a session or database read.
 * @whererun [CLIENT]
 */

"use client";

import { SwitcherSelect } from "@/components/workspaces/switcher-select";
import { useShellData } from "@/components/workspaces/use-shell-data";

/** The switcher; nothing until the list arrives, and nothing when signed out. */
export const WorkspaceSwitcher = () => {
  const data = useShellData();
  if (!data) return null;
  return <SwitcherSelect workspaces={data.workspaces} active={data.active} />;
};
