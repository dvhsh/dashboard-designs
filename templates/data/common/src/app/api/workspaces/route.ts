/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The caller's workspaces for the switcher.
 * @whererun [SERVER]
 */

import { getAuth } from "@/lib/auth/auth";
import { defineRoute } from "@/lib/http/define-route";
import { listWorkspaces } from "@/lib/workspaces/list";

/** `{ workspaces, active, me }`. */
export const GET = defineRoute({ auth: "user", name: "workspaces.list" }, async ({ request }) =>
  listWorkspaces({ auth: await getAuth(), headers: request.headers }),
);
