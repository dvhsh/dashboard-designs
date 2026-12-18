/**
 * @file list.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The switcher's list: the caller's workspaces, an active one only while it is still theirs, and who is signed in for the shell.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { listWorkspaces } from "@/lib/workspaces/list";
import { signUp, testAuth } from "../../_helpers/test-auth";

let auth: Auth;
beforeEach(() => {
  auth = testAuth();
});

test("signed out is null; signed in lists the caller's workspaces and the active one", async () => {
  expect(await listWorkspaces({ auth, headers: new Headers() })).toBeNull();
  const ana = await signUp(auth, "ana@x.dev");
  const org = await auth.api.createOrganization({
    body: { name: "Acme", slug: "acme" },
    headers: ana.headers,
  });
  await auth.api.setActiveOrganization({ body: { organizationId: org?.id }, headers: ana.headers });
  expect(await listWorkspaces({ auth, headers: ana.headers })).toEqual({
    workspaces: [{ id: org?.id, name: "Acme" }],
    active: org?.id,
    me: { name: "Test", email: "ana@x.dev", image: null },
  });
});
