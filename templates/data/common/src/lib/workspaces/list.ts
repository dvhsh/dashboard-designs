/**
 * @file list.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The caller's workspaces and the active one, for the switcher. Fetched by the browser after the page shows, so no page render waits on it.
 * @whererun [SERVER]
 */

import type { Auth } from "@/lib/auth/auth";

/** What the switcher shows. `active` is "" when none is active (or it is no longer the caller's). */
export type WorkspaceList = { workspaces: { id: string; name: string }[]; active: string };

/**
 * The caller's workspaces.
 * @param deps Auth and the caller's request headers.
 * @returns Null when signed out.
 */
export const listWorkspaces = async ({
  auth,
  headers,
}: {
  auth: Auth;
  headers: Headers;
}): Promise<WorkspaceList | null> => {
  const session = await auth.api.getSession({ headers });
  if (!session) return null;
  const orgs = await auth.api.listOrganizations({ headers });
  const stored =
    (session.session as { activeOrganizationId?: string | null }).activeOrganizationId ?? "";
  return {
    workspaces: orgs.map((o) => ({ id: o.id, name: o.name })),
    active: orgs.some((o) => o.id === stored) ? stored : "",
  };
};
