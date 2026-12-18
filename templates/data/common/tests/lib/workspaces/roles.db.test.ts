/**
 * @file roles.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Role changes: only an owner hands out or takes away ownership, and the last owner cannot step down.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { setMemberRole } from "@/lib/workspaces/roles";
import { signUp, testAuth } from "../../_helpers/test-auth";

let auth: Auth;
beforeEach(() => {
  auth = testAuth();
});

const team = async () => {
  const ana = await signUp(auth, "ana@x.dev");
  const ben = await signUp(auth, "ben@x.dev");
  const org = await auth.api.createOrganization({
    body: { name: "Acme", slug: "acme" },
    headers: ana.headers,
  });
  const orgId = org?.id as string;
  await auth.api.addMember({ body: { userId: ben.userId, role: "admin", organizationId: orgId } });
  for (const h of [ana.headers, ben.headers])
    await auth.api.setActiveOrganization({ body: { organizationId: orgId }, headers: h });
  const members = await auth.api.listMembers({
    query: { organizationId: orgId },
    headers: ana.headers,
  });
  const id = (email: string) => members.members.find((m) => m.user.email === email)?.id as string;
  const actor = async (h: Headers) => (await actorFrom(h, auth)) as never;
  return { ana, ben, anaId: id("ana@x.dev"), benId: id("ben@x.dev"), actor };
};

describe("setMemberRole", () => {
  test("an admin cannot make anyone an owner, themselves included", async () => {
    const { ben, benId, actor } = await team();
    expect(
      (
        await setMemberRole(await actor(ben.headers), benId, "owner", {
          auth,
          headers: ben.headers,
        })
      ).error,
    ).toBe("workspaces.errors.refused");
  });

  test("the last owner cannot step down; with a second owner they can", async () => {
    const { ana, anaId, benId, actor } = await team();
    const a = await actor(ana.headers);
    expect((await setMemberRole(a, anaId, "member", { auth, headers: ana.headers })).error).toBe(
      "workspaces.errors.lastOwner",
    );
    expect((await setMemberRole(a, benId, "owner", { auth, headers: ana.headers })).ok).toBe(true);
    expect((await setMemberRole(a, anaId, "member", { auth, headers: ana.headers })).ok).toBe(true);
  });
});
