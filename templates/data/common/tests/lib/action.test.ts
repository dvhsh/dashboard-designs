/**
 * @file action.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description action(): the 401, 403 and 400 gates in order, and errors as results, never throws.
 * @whererun [SERVER]
 */

import { redirect } from "next/navigation";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import { action } from "@/lib/action";
import type { Actor } from "@/lib/auth/actor";
import { AppError } from "@/lib/errors";

const admin: Actor = { kind: "user", id: "u1", role: "admin" };
const plain: Actor = { kind: "user", id: "u2", role: "user" };
const input = z.object({ name: z.string().min(2) });

const rename = (actor: Actor | null, run = async (d: { name: string }) => d.name.toUpperCase()) =>
  action({ input, permission: "audit:read", actor: async () => actor }, run);

describe("action", () => {
  test("runs the handler with parsed input and the actor", async () => {
    const seen: Actor[] = [];
    const act = action({ input, permission: null, actor: async () => plain }, async (d, who) => {
      seen.push(who);
      return d.name;
    });
    expect(await act({ name: "ok" })).toEqual({ ok: true, data: "ok" });
    expect(seen).toEqual([plain]);
  });

  test("an API key is UNAUTHORIZED: keys are for routes, not actions", async () => {
    const key: Actor = {
      kind: "apiKey",
      id: "k1",
      userId: "u1",
      role: "admin",
      permissions: { audit: ["read"] },
    };
    expect(await rename(key)({ name: "ok" })).toMatchObject({
      ok: false,
      error: { code: "UNAUTHORIZED" },
    });
  });

  test("an account that must set up TOTP is FORBIDDEN", async () => {
    expect(await rename({ ...admin, needsTotp: true })({ name: "ok" })).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
  });

  test("nobody signed in is UNAUTHORIZED", async () => {
    expect(await rename(null)({ name: "ok" })).toMatchObject({
      ok: false,
      error: { code: "UNAUTHORIZED" },
    });
  });

  test("a missing permission is FORBIDDEN, before input is read", async () => {
    expect(await rename(plain)({ name: 1 })).toMatchObject({ error: { code: "FORBIDDEN" } });
  });

  test("bad input is VALIDATION with per-field messages", async () => {
    const result = await rename(admin)({ name: "x" });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(result.ok === false && result.error.fields?.name).toBeTruthy();
  });

  test("an AppError from the handler keeps its code and copy", async () => {
    const act = rename(admin, async () => {
      throw new AppError("CONFLICT", "Name taken.");
    });
    expect(await act({ name: "ok" })).toEqual({
      ok: false,
      error: { code: "CONFLICT", message: "Name taken." },
    });
  });

  test("anything else is INTERNAL and its message never leaks", async () => {
    const act = rename(admin, async () => {
      throw new Error("password=hunter2");
    });
    const result = await act({ name: "ok" });
    expect(result).toMatchObject({ ok: false, error: { code: "INTERNAL" } });
    expect(JSON.stringify(result)).not.toContain("hunter2");
  });
});

describe("action observability", () => {
  test("an unexpected throw is reported; an AppError is not", async () => {
    const report = vi.fn();
    const boom = new Error("db down");
    const failing = action(
      { input, permission: null, actor: async () => plain, report },
      async () => {
        throw boom;
      },
    );
    await failing({ name: "ok" });
    expect(report).toHaveBeenCalledWith("error", boom, { kind: "action" });
    const refusing = action(
      { input, permission: null, actor: async () => plain, report },
      async () => {
        throw new AppError("CONFLICT");
      },
    );
    await refusing({ name: "ok" });
    expect(report).toHaveBeenCalledTimes(1);
  });
});

test("redirect() inside an action is rethrown for Next, not reported", async () => {
  const report = vi.fn();
  const act = action({ input, permission: null, actor: async () => plain, report }, async () =>
    redirect("/overview"),
  );
  await expect(act({ name: "ok" })).rejects.toThrow("NEXT_REDIRECT");
  expect(report).not.toHaveBeenCalled();
});
