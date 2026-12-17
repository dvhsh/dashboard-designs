/**
 * @file cache-scope.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests cache scopes: role scope keeps the role, the user key is a keyed hash that never
 *   holds the user id, and no caller gets public scope.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { PUBLIC_SCOPE, roleScope, scopeOf, userScope } from "@/lib/cache/cache-scope";

const SECRET = "s".repeat(32);

describe("cache scope", () => {
  test("role scope keeps the role", () => {
    expect(roleScope("admin")).toEqual({ kind: "role", role: "admin" });
  });

  test("user key is stable, per user and per secret, and hides the id", async () => {
    const a = await userScope("user-123", SECRET);
    expect(await userScope("user-123", SECRET)).toEqual(a);
    expect(await userScope("user-456", SECRET)).not.toEqual(a);
    expect(await userScope("user-123", "t".repeat(32))).not.toEqual(a);
    expect(JSON.stringify(a)).not.toContain("user-123");
    expect(a).toMatchObject({ kind: "user", userKey: expect.stringMatching(/^[\w-]{43}$/) });
  });

  test("scopeOf picks the audience", async () => {
    const user = { kind: "user", id: "u1", role: "viewer" };
    expect(await scopeOf(null, SECRET, "role")).toEqual(PUBLIC_SCOPE);
    expect(await scopeOf(user, SECRET, "role")).toEqual({ kind: "role", role: "viewer" });
    expect(await scopeOf(user, SECRET, "user")).toEqual(await userScope("u1", SECRET));
  });

  test("a caller with no id or role never gets a shared scope", async () => {
    await expect(scopeOf({ kind: "system", id: null }, SECRET, "user")).rejects.toThrow(/no user/);
    await expect(scopeOf({ kind: "user", id: "u1" }, SECRET, "role")).rejects.toThrow(/no role/);
    await expect(scopeOf(null, SECRET, "user")).rejects.toThrow(/signed out/);
  });
});
