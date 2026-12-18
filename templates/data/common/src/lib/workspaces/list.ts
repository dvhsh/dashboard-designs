/**
 * @file list.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The caller's workspaces and the active one, for the switcher, and who is signed in, for the shell's account menu. Fetched by the browser after the page shows, so no page render waits on it.
 * @whererun [SERVER]
 */

import type { Auth } from "@/lib/auth/auth";

/**
 * What the switcher and the account menu show. `active` is "" when none is active (or it is no
 * longer the caller's); `me` is the signed-in person.
 */
export type WorkspaceList = {
  workspaces: { id: string; name: string }[];
  active: string;
  me: { name: string; email: string; image: string | null };
};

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
    me: {
      name: session.user.name,
      email: session.user.email,
      image: session.user.image ?? null,
    },
  };
};
