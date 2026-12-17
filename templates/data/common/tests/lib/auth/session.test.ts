/**
 * @file session.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description actorFrom (cookie, key, bad key), requireUser and requirePageUser.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Auth } from "@/lib/auth/auth";
import { actorFrom, requirePageUser, requireUser } from "@/lib/auth/session";
import { signUp, testAuth } from "../../_helpers/test-auth";

let auth: Auth;
beforeEach(() => {
  auth = testAuth();
});

const deps = (headers: Headers) => ({ headers: async () => headers, auth: async () => auth });

describe("actorFrom", () => {
  test("a session cookie is a user with their role", async () => {
    const { headers, userId } = await signUp(auth, "a@x.dev", "admin");
    expect(await actorFrom(headers, auth)).toEqual({ kind: "user", id: userId, role: "admin" });
  });

  test("no cookie and no key is nobody", async () => {
    expect(await actorFrom(new Headers(), auth)).toBeNull();
  });

  test("an API key is the key, with its permissions", async () => {
    const { userId } = await signUp(auth, "b@x.dev");
    const created = await auth.api.createApiKey({
      body: { name: "ci", userId, permissions: { apiKey: ["read"] } },
    });
    const actor = await actorFrom(new Headers({ "x-api-key": created.key }), auth);
    expect(actor).toEqual({
      kind: "apiKey",
      id: created.id,
      userId,
      permissions: { apiKey: ["read"] },
    });
  });

  test("a bad key is nobody, even beside a valid cookie", async () => {
    const { headers } = await signUp(auth, "c@x.dev");
    headers.set("x-api-key", "dk_nope");
    expect(await actorFrom(headers, auth)).toBeNull();
  });
});

describe("requireUser", () => {
  test("returns the signed-in user", async () => {
    const { headers, userId } = await signUp(auth, "d@x.dev");
    expect((await requireUser(deps(headers))).id).toBe(userId);
  });

  test("throws UNAUTHORIZED when nobody is signed in", async () => {
    await expect(requireUser(deps(new Headers()))).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  test("refuses an API key: keys are not users", async () => {
    const { userId } = await signUp(auth, "e@x.dev");
    const { key } = await auth.api.createApiKey({ body: { userId } });
    await expect(requireUser(deps(new Headers({ "x-api-key": key })))).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});

describe("requirePageUser", () => {
  test("returns the signed-in user", async () => {
    const { headers, userId } = await signUp(auth, "f@x.dev");
    expect((await requirePageUser("/settings", deps(headers))).id).toBe(userId);
  });

  test("redirects to sign-in with a safe next path", async () => {
    await expect(requirePageUser("/settings?tab=keys", deps(new Headers()))).rejects.toMatchObject({
      digest: expect.stringContaining("/sign-in?next=%2Fsettings%3Ftab%3Dkeys"),
    });
    await expect(requirePageUser("//evil.example", deps(new Headers()))).rejects.toMatchObject({
      digest: expect.stringContaining("/sign-in?next=%2F;"),
    });
  });

  test("other failures are not turned into a redirect", async () => {
    const broken = {
      headers: async () => new Headers(),
      auth: async () => Promise.reject(new Error("db down")),
    };
    await expect(requirePageUser("/x", broken)).rejects.toThrow("db down");
  });
});
