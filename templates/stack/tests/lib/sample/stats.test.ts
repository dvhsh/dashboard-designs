/**
 * @file stats.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests getStats builds on both targets: no cache directive, which fails the build
 *   when Cache Components is off (Cloudflare).
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { getStats } from "@/lib/sample/stats";

describe("getStats", () => {
  test("returns the stats without the cache directive", async () => {
    expect(await getStats()).toHaveLength(3);
    const source = fs.readFileSync(path.join(process.cwd(), "src/lib/sample/stats.ts"), "utf8");
    expect(source).not.toMatch(/^\s*["']use cache["']/m);
  });
});
