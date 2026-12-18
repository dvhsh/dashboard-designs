/**
 * @file invites.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A workspace invitation works only for the account it was sent to, and a workspace never loses its last owner.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { acceptWorkspaceInvite, inviteMember } from "@/lib/workspaces/invites";
import { signUp, testAuth } from "../../_helpers/test-auth";

let auth: Auth;
beforeEach(() => {
  auth = testAuth();
});

const workspace = async () => {
  const ana = await signUp(auth, "ana@x.dev");
  const org = await auth.api.createOrganization({
    body: { name: "Acme", slug: "acme" },
    headers: ana.headers,
  });
  return { ana, orgId: org?.id as string };
};

describe("workspace invitations", () => {
  test("only the addressee can accept, and then belongs to the workspace", async () => {
    const { ana, orgId } = await workspace();
    const invite = await auth.api.createInvitation({
      body: { email: "ben@x.dev", role: "member", organizationId: orgId },
      headers: ana.headers,
    });
    const eve = await signUp(auth, "eve@x.dev");
    expect(await acceptWorkspaceInvite(invite.id, { auth, headers: eve.headers })).toEqual({
      ok: false,
      error: "workspaces.errors.otherEmail",
    });
    const ben = await signUp(auth, "ben@x.dev");
    expect(await acceptWorkspaceInvite(invite.id, { auth, headers: ben.headers })).toEqual({
      ok: true,
      orgId,
    });
    const members = await auth.api.listMembers({
      query: { organizationId: orgId },
      headers: ana.headers,
    });
    expect(members.members.map((m) => m.user.email).sort()).toEqual(["ana@x.dev", "ben@x.dev"]);
  });

  test("the last owner cannot leave or be removed", async () => {
    const { ana, orgId } = await workspace();
    await expect(
      auth.api.leaveOrganization({ body: { organizationId: orgId }, headers: ana.headers }),
    ).rejects.toBeTruthy();
    await expect(
      auth.api.removeMember({
        body: { memberIdOrEmail: "ana@x.dev", organizationId: orgId },
        headers: ana.headers,
      }),
    ).rejects.toBeTruthy();
  });

  test("an address with no account cannot be invited: they could never sign up", async () => {
    const { ana, orgId } = await workspace();
    await auth.api.setActiveOrganization({ body: { organizationId: orgId }, headers: ana.headers });
    const actor = (await actorFrom(ana.headers, auth)) as never;
    expect(
      (
        await inviteMember(
          actor,
          { email: "nobody@x.dev", role: "member" },
          { auth, headers: ana.headers },
        )
      ).error,
    ).toBe("workspaces.errors.noAccount");
    await signUp(auth, "ben@x.dev");
    expect(
      (
        await inviteMember(
          actor,
          { email: "ben@x.dev", role: "member" },
          { auth, headers: ana.headers },
        )
      ).ok,
    ).toBe(true);
  });
});
