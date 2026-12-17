/**
 * @file url.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cloudflare database URL: Hyperdrive when bound, else DATABASE_URL.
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

const { databaseUrl, shareConnections } = await import("@/lib/db/url");
const { env } = await import("@/lib/env");

afterEach(() => {
  context.env = undefined;
});

test("uses the Hyperdrive connection string when bound", () => {
  context.env = { HYPERDRIVE: { connectionString: "postgres://hd@host/db" } };
  expect(databaseUrl()).toBe("postgres://hd@host/db");
});

test("falls back to DATABASE_URL outside a Worker", () => {
  expect(databaseUrl()).toBe(env.DATABASE_URL ?? "");
});

test("connections are shared except through Hyperdrive", () => {
  expect(shareConnections()).toBe(true);
  context.env = { HYPERDRIVE: { connectionString: "postgres://hd@host/db" } };
  expect(shareConnections()).toBe(false);
});
