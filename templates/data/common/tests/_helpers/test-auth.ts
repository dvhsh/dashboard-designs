/**
 * @file test-auth.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description An in-memory auth instance and a sign-up helper that returns the session cookie.
 * @whererun [SERVER]
 */

import { memoryAdapter } from "better-auth/adapters/memory";
import { type Auth, createAuth } from "@/lib/auth/auth";
import { memoryKv } from "@/lib/kv";

/** A fresh auth instance on better-auth's memory adapter. */
export const testAuth = (): Auth =>
  createAuth({
    database: memoryAdapter({ user: [], session: [], account: [], verification: [], apikey: [] }),
    secret: "test-secret-test-secret-test-secret-00",
    baseURL: "http://localhost:3000",
    kv: memoryKv(),
  });

/**
 * Sign a new user up and return request headers carrying their session cookie.
 * @param auth Auth instance.
 * @param email Unique per test.
 * @param role Role to give the user afterwards.
 */
export const signUp = async (
  auth: Auth,
  email: string,
  role?: string,
): Promise<{ headers: Headers; userId: string }> => {
  const { headers, response } = await auth.api.signUpEmail({
    body: { email, password: "correct horse battery", name: "Test" },
    returnHeaders: true,
  });
  if (role) await (await auth.$context).internalAdapter.updateUser(response.user.id, { role });
  const cookie = headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  return { headers: new Headers({ cookie }), userId: response.user.id };
};
