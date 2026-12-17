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
    memoryAdapter({ user: [], session: [], account: [], verification: [], apikey: [] }),
  migrateAuth: (...args: unknown[]) => migrateAuth(...(args as [])),
}));

const { getAuth } = await import("@/lib/auth/auth");

beforeEach(() => {
  (globalThis as { __auth?: unknown }).__auth = undefined;
  migrateAuth.mockReset().mockResolvedValue(undefined);
});

describe("getAuth", () => {
  test("is one instance per process, migrated once", async () => {
    const [a, b] = await Promise.all([getAuth(), getAuth()]);
    expect(a).toBe(b);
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
    await auth.api.signUpEmail({ body });
    const signedIn = await auth.api.signInEmail({ body });
    expect(signedIn.user.email).toBe("s@x.dev");
  });
});
