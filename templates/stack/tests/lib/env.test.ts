/**
 * @file env.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Env parsing: valid config, every bad key named, production-only keys, the build-time skip.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { parseEnv } from "@/lib/env";

const base = {
  NODE_ENV: "test",
  APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgres://u@localhost/app",
  BETTER_AUTH_SECRET: "s".repeat(32),
};
const prod = { ...base, NODE_ENV: "production" };

describe("parseEnv", () => {
  test("parses valid env", () => {
    expect(parseEnv(base)).toEqual({
      ...base,
      TRUST_REQUEST_ID: false,
      LOG_LEVEL: "info",
      STORAGE_DIR: "./storage",
    });
  });

  test("throws naming every bad key", () => {
    expect(() => parseEnv({ NODE_ENV: "x" })).toThrow(
      /NODE_ENV[\s\S]*APP_URL|APP_URL[\s\S]*NODE_ENV/,
    );
  });

  test("auth secret must be 32+ characters", () => {
    expect(() => parseEnv({ ...base, BETTER_AUTH_SECRET: "short" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  test("blank values count as missing", () => {
    expect(() => parseEnv({ ...base, APP_URL: "  " })).toThrow(/APP_URL/);
  });

  test("production servers need REDIS_URL", () => {
    expect(() => parseEnv(prod, "coolify")).toThrow(/REDIS_URL: required in production/);
    expect(parseEnv({ ...prod, REDIS_URL: "redis://r:6379" }, "coolify").REDIS_URL).toBe(
      "redis://r:6379",
    );
  });

  test("Cloudflare needs neither REDIS_URL nor DATABASE_URL", () => {
    const { DATABASE_URL: _, ...rest } = base;
    expect(() => parseEnv({ ...rest, NODE_ENV: "production" }, "cloudflare")).not.toThrow();
    expect(() => parseEnv({ ...rest }, "coolify")).toThrow(/DATABASE_URL: required/);
  });

  test("next build does not need production-only keys", () => {
    expect(parseEnv({ ...prod, NEXT_PHASE: "phase-production-build" })).toEqual({
      ...prod,
      TRUST_REQUEST_ID: false,
      LOG_LEVEL: "info",
      STORAGE_DIR: "./storage",
    });
  });

  test("short CRON_SECRET is refused", () => {
    expect(() => parseEnv({ ...base, CRON_SECRET: "short" })).toThrow(/CRON_SECRET/);
  });

  test("SKIP_ENV_VALIDATION fills placeholders during build", () => {
    expect(
      parseEnv({ SKIP_ENV_VALIDATION: "true", NEXT_PHASE: "phase-production-build" }).APP_URL,
    ).toBe("http://localhost:3000");
  });

  test("SKIP_ENV_VALIDATION is refused on a production server", () => {
    expect(() => parseEnv({ ...prod, SKIP_ENV_VALIDATION: "true" })).toThrow(/production server/);
  });
});

describe("TRUST_REQUEST_ID", () => {
  test("is off unless set to true", () => {
    expect(parseEnv(base).TRUST_REQUEST_ID).toBe(false);
    expect(parseEnv({ ...base, TRUST_REQUEST_ID: "true" }).TRUST_REQUEST_ID).toBe(true);
  });
});

describe("LOG_LEVEL", () => {
  test("defaults to info and refuses unknown levels", () => {
    expect(parseEnv(base).LOG_LEVEL).toBe("info");
    expect(() => parseEnv({ ...base, LOG_LEVEL: "loud" })).toThrow(/LOG_LEVEL/);
  });
});
