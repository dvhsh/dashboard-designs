/**
 * @file auth.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description getAuth: one instance per process, migrated first, a failed start-up retried.
 * @whererun [SERVER]
 */

import { memoryAdapter } from "better-auth/adapters/memory";
import { beforeEach, describe, expect, test, vi } from "vitest";

const migrateAuth = vi.fn(async () => {});
vi.mock("@/lib/db/adapter", () => ({
  authDatabase: () =>
    memoryAdapter({
      user: [],
      session: [],
      account: [],
      verification: [],
      apikey: [],
      passkey: [],
      member: [],
    }),
  migrateAuth: (...args: unknown[]) => migrateAuth(...(args as [])),
}));

// Password sign-in end to end, whatever SIGN_IN this app ships with.
vi.mock("@/constants/auth", async (real) => ({
  ...(await real<typeof import("@/constants/auth")>()),
  SIGN_IN: { password: true, passkey: true },
}));

const { authRoute, getAuth } = await import("@/lib/auth/auth");

beforeEach(() => {
  (globalThis as { __auth?: unknown }).__auth = undefined;
  (globalThis as { __authMigrated?: unknown }).__authMigrated = undefined;
  migrateAuth.mockReset().mockResolvedValue(undefined);
});

describe("getAuth", () => {
  test("is one instance per process, migrated once", async () => {
    const [a, b] = await Promise.all([getAuth(), getAuth()]);
    expect(a).toBe(b);
    expect(migrateAuth).toHaveBeenCalledTimes(1);
  });

  test("unshared: a fresh instance per call, migrated once", async () => {
    const a = await getAuth(false);
    const b = await getAuth(false);
    expect(a).not.toBe(b);
    expect(migrateAuth).toHaveBeenCalledTimes(1);
  });

  test("a failed migration is retried on the next call", async () => {
    migrateAuth.mockRejectedValueOnce(new Error("db down"));
    await expect(getAuth()).rejects.toThrow("db down");
    await expect(getAuth()).resolves.toBeDefined();
    expect(migrateAuth).toHaveBeenCalledTimes(2);
  });

  test("sessions survive in the database: sign-up then sign-in works end to end", async () => {
    const auth = await getAuth();
    const body = { email: "s@x.dev", password: "correct horse battery", name: "S" };
    await auth.api.createUser({ body: { ...body, role: "user" } });
    const signedIn = await auth.api.signInEmail({ body });
    expect(signedIn.user.email).toBe("s@x.dev");
  });
});

describe("authRoute", () => {
  const handler = vi.fn(async () => new Response("ok"));
  const route = authRoute(async () => ({ handler }) as never);

  test("API keys cannot be made, changed or deleted over HTTP: keys.ts audits them", async () => {
    for (const path of [
      "api-key/create",
      "api-key/update",
      "api-key/delete",
      "api-key/delete-all-expired-api-keys",
      "api-key/cr%65ate",
      "api%2Dkey/create",
      "API-KEY/CREATE",
    ]) {
      const res = await route(
        new Request(`http://localhost:3000/api/auth/${path}`, { method: "POST" }),
      );
      expect(res.status).toBe(404);
    }
    expect(handler).not.toHaveBeenCalled();
  });

  test("everything else goes to better-auth", async () => {
    const res = await route(new Request("http://localhost:3000/api/auth/sign-in/email"));
    expect(await res.text()).toBe("ok");
  });
});
