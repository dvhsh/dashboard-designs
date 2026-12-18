/**
 * @file membership.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A request acts in a workspace only when one is active and the person is a member of it, with a role the action allows.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { requireMember } from "@/lib/workspaces/membership";
import { signUp, testAuth } from "../../_helpers/test-auth";

let auth: Auth;
beforeEach(() => {
  auth = testAuth();
});

const actorOf = async (headers: Headers) =>
  (await actorFrom(headers, auth)) as NonNullable<Awaited<ReturnType<typeof actorFrom>>>;

describe("requireMember", () => {
  test("no active workspace is refused", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    await expect(requireMember(await actorOf(ana.headers), { auth })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  test("a new sign-in opens a workspace the person belongs to", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    const org = await auth.api.createOrganization({
      body: { name: "Acme", slug: "acme" },
      headers: ana.headers,
    });
    const { headers } = await auth.api.signInEmail({
      body: { email: "ana@x.dev", password: "correct horse battery" },
      returnHeaders: true,
    });
    const cookie = headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    expect(await requireMember(await actorOf(new Headers({ cookie })), { auth })).toEqual({
      orgId: org?.id,
      role: "owner",
    });
  });

  test("the owner of the active workspace passes, with its role", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    const org = await auth.api.createOrganization({
      body: { name: "Acme", slug: "acme" },
      headers: ana.headers,
    });
    await auth.api.setActiveOrganization({
      body: { organizationId: org?.id },
      headers: ana.headers,
    });
    expect(await requireMember(await actorOf(ana.headers), { auth })).toEqual({
      orgId: org?.id,
      role: "owner",
    });
  });

  test("someone removed from the active workspace is refused", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    const ben = await signUp(auth, "ben@x.dev");
    const org = await auth.api.createOrganization({
      body: { name: "Acme", slug: "acme" },
      headers: ana.headers,
    });
    await auth.api.addMember({
      body: { userId: ben.userId, role: "member", organizationId: org?.id },
    });
    await auth.api.setActiveOrganization({
      body: { organizationId: org?.id },
      headers: ben.headers,
    });
    const benActor = await actorOf(ben.headers);
    expect((await requireMember(benActor, { auth })).role).toBe("member");
    await expect(requireMember(benActor, { auth }, ["owner", "admin"])).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await auth.api.removeMember({
      body: { memberIdOrEmail: "ben@x.dev", organizationId: org?.id },
      headers: ana.headers,
    });
    await expect(requireMember(benActor, { auth })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
