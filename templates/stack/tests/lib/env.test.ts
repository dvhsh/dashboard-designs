/**
 * @file env.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Env parsing accepts valid config and names every bad key.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  test("parses valid env", () => {
    expect(
      parseEnv({ NODE_ENV: "test", APP_URL: "http://localhost:3000" }),
    ).toEqual({ NODE_ENV: "test", APP_URL: "http://localhost:3000" });
  });

  test("throws naming every bad key", () => {
    expect(() => parseEnv({ NODE_ENV: "x" })).toThrow(
      /NODE_ENV[\s\S]*APP_URL|APP_URL[\s\S]*NODE_ENV/,
    );
  });
});
