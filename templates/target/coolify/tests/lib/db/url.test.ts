/**
 * @file url.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Coolify database URL comes from env.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { databaseUrl, shareConnections } from "@/lib/db/url";
import { env } from "@/lib/env";

test("is DATABASE_URL", () => {
  expect(databaseUrl()).toBe(env.DATABASE_URL);
});

test("connections are always shared", () => {
  expect(shareConnections()).toBe(true);
});
