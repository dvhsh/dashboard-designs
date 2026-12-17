/**
 * @file env.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bindings: strict inside a Worker, undefined outside one.
 * @whererun [SERVER]
 */

import { afterEach, expect, test, vi } from "vitest";

const context = vi.hoisted(() => ({ env: undefined as Record<string, unknown> | undefined }));
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => {
    if (!context.env) throw new Error("no context");
    return { env: context.env };
  },
}));

const { bindings, maybeBindings } = await import("@/lib/cloudflare/env");

afterEach(() => {
  context.env = undefined;
});

test("bindings returns the Worker env", () => {
  context.env = { KV: "kv" };
  expect(bindings()).toEqual({ KV: "kv" });
});

test("outside a Worker, bindings throws and maybeBindings is undefined", () => {
  expect(() => bindings()).toThrow("no context");
  expect(maybeBindings()).toBeUndefined();
});
