/**
 * @file permissions.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description can(): roles, API key scopes, the system actor and unknown roles.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import {
  can,
  grantable,
  heldPermissions,
  type Permission,
  toStatements,
} from "@/lib/auth/permissions";

const user = (role: string): Actor => ({ kind: "user", id: "u1", role });
const key = (permissions: Record<string, string[]>, role = "admin"): Actor => ({
  kind: "apiKey",
  id: "k1",
  userId: "u1",
  role,
  permissions,
});

describe("can", () => {
  test("nobody signed in can do nothing", () => {
    expect(can(null, "audit:read")).toBe(false);
  });

  test("the system actor can do anything", () => {
    expect(can({ kind: "system", id: null }, "user:delete")).toBe(true);
  });

  test("admins read the audit log; users do not", () => {
    expect(can(user("admin"), "audit:read")).toBe(true);
    expect(can(user("user"), "audit:read")).toBe(false);
  });

  test("admins and users may use AI", () => {
    expect(can(user("admin"), "ai:use")).toBe(true);
    expect(can(user("user"), "ai:use")).toBe(true);
    expect(can(key({ audit: ["read"] }), "ai:use")).toBe(false);
  });

  test("users manage their own API keys", () => {
    expect(can(user("user"), "apiKey:create")).toBe(true);
  });

  test("any of several comma-separated roles is enough", () => {
    expect(can(user("user,admin"), "user:ban")).toBe(true);
  });

  test("an unknown role grants nothing", () => {
    expect(can(user("root"), "apiKey:read")).toBe(false);
  });

  test("an API key can do only what it lists", () => {
    const k = key({ audit: ["read"] });
    expect(can(k, "audit:read")).toBe(true);
    expect(can(k, "user:list")).toBe(false);
  });

  test("a key loses what its owner has lost", () => {
    expect(can(key({ audit: ["read"] }, "user"), "audit:read")).toBe(false);
  });
});

describe("grantable", () => {
  test("a user can grant only what they hold", () => {
    expect(grantable(user("user"), ["apiKey:read"])).toBe(true);
    expect(grantable(user("user"), ["apiKey:read", "audit:read"])).toBe(false);
    expect(grantable(user("admin"), ["audit:read"])).toBe(true);
  });
});

describe("toStatements", () => {
  test("groups permissions by resource", () => {
    const list: Permission[] = ["audit:read", "apiKey:read", "apiKey:revoke"];
    expect(toStatements(list)).toEqual({ audit: ["read"], apiKey: ["read", "revoke"] });
  });
});

describe("metrics:read", () => {
  test("admins and admin-made keys with it read metrics; users never", () => {
    expect(can(user("admin"), "metrics:read")).toBe(true);
    expect(can(user("user"), "metrics:read")).toBe(false);
    expect(can(key({ metrics: ["read"] }), "metrics:read")).toBe(true);
    expect(can(key({ metrics: ["read"] }, "user"), "metrics:read")).toBe(false);
  });
});

describe("heldPermissions", () => {
  test("a user holds key and AI permissions but not invites or the audit log", () => {
    const held = heldPermissions(user("user"));
    expect(held).toContain("apiKey:create");
    expect(held).not.toContain("invite:create");
    expect(held).not.toContain("audit:read");
  });

  test("an admin holds invites", () => {
    expect(heldPermissions(user("admin"))).toEqual(
      expect.arrayContaining(["invite:create", "invite:read", "invite:revoke"]),
    );
  });
});
