/**
 * @file workspace-switcher.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The workspace switcher in the app shell: the person's workspaces, the active one chosen, and a way to make a new one. Links to the workspace's projects.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { SwitcherSelect } from "@/components/workspaces/switcher-select";
import { Link } from "@/i18n/navigation";
import { getAuth } from "@/lib/auth/auth";

/** The switcher; renders nothing when signed out. */
export const WorkspaceSwitcher = async () => {
  // The request first: reading it is what keeps this out of the prerendered shell.
  const h = await headers();
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: h });
  if (!session) return null;
  const t = await getTranslations("workspaces");
  const orgs = await auth.api.listOrganizations({ headers: h });
  const active =
    (session.session as { activeOrganizationId?: string | null }).activeOrganizationId ?? "";
  return (
    <div className="flex flex-col gap-1 text-sm">
      <SwitcherSelect workspaces={orgs.map((o) => ({ id: o.id, name: o.name }))} active={active} />
      {active ? <Link href="/projects">{t("projects")}</Link> : null}
    </div>
  );
};
