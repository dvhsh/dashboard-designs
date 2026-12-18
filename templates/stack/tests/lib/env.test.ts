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
const mail = { RESEND_API_KEY: "re_test_key", MAIL_FROM: "App <noreply@x.dev>" };
const prod = { ...base, ...mail, NODE_ENV: "production" };

describe("parseEnv", () => {
  test("parses valid env", () => {
    expect(parseEnv(base)).toEqual({
      ...base,
      TRUST_REQUEST_ID: false,
      LOG_LEVEL: "info",
      STORAGE_DIR: "./storage",
      MAIL_DISABLED: false,
      MOTION_GALLERY: false,
      I18N_LOCALES: "en",
      CAPTCHA_PROVIDER: "turnstile",
      CAPTCHA_MODE: "interactive",
      LEGAL: false,
      LEGAL_MIN_AGE: 13,
      LEGAL_REFUNDS: false,
      LEGAL_REFUND_DAYS: 14,
      LEGAL_VERSION: "2026-01-01",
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
    expect(() =>
      parseEnv({ ...rest, ...mail, NODE_ENV: "production" }, "cloudflare"),
    ).not.toThrow();
    expect(() => parseEnv({ ...rest }, "coolify")).toThrow(/DATABASE_URL: required/);
  });

  test("next build does not need production-only keys", () => {
    expect(parseEnv({ ...prod, NEXT_PHASE: "phase-production-build" })).toEqual({
      ...prod,
      TRUST_REQUEST_ID: false,
      LOG_LEVEL: "info",
      STORAGE_DIR: "./storage",
      MAIL_DISABLED: false,
      MOTION_GALLERY: false,
      I18N_LOCALES: "en",
      CAPTCHA_PROVIDER: "turnstile",
      CAPTCHA_MODE: "interactive",
      LEGAL: false,
      LEGAL_MIN_AGE: 13,
      LEGAL_REFUNDS: false,
      LEGAL_REFUND_DAYS: 14,
      LEGAL_VERSION: "2026-01-01",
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

  test("a production server needs a mail key unless mail is disabled", () => {
    const { RESEND_API_KEY: _, ...noKey } = prod;
    const withRedis = { ...noKey, REDIS_URL: "redis://r:6379" };
    expect(() => parseEnv(withRedis, "coolify")).toThrow(/RESEND_API_KEY: required in production/);
    expect(parseEnv({ ...withRedis, MAIL_DISABLED: "true" }, "coolify").MAIL_DISABLED).toBe(true);
    expect(() =>
      parseEnv({ ...withRedis, NEXT_PHASE: "phase-production-build" }, "coolify"),
    ).not.toThrow();
  });

  test("a mail key needs MAIL_FROM", () => {
    expect(() => parseEnv({ ...base, RESEND_API_KEY: "re_test_key" })).toThrow(
      /MAIL_FROM: required when RESEND_API_KEY is set/,
    );
  });

  test("MAIL_DISABLED accepts every spelling of true", () => {
    const { RESEND_API_KEY: _, ...noKey } = prod;
    const env = { ...noKey, REDIS_URL: "redis://r:6379", MAIL_DISABLED: "1" };
    expect(parseEnv(env, "coolify").MAIL_DISABLED).toBe(true);
  });

  test("captcha keys come as a pair", () => {
    expect(() => parseEnv({ ...base, CAPTCHA_SITE_KEY: "site" })).toThrow(
      "CAPTCHA_SECRET_KEY: required when CAPTCHA_SITE_KEY is set",
    );
    expect(() => parseEnv({ ...base, CAPTCHA_SECRET_KEY: "secret" })).toThrow(
      "CAPTCHA_SITE_KEY: required when CAPTCHA_SECRET_KEY is set",
    );
  });

  test("captcha mode is invisible or interactive", () => {
    expect(() => parseEnv({ ...base, CAPTCHA_MODE: "loud" })).toThrow(/CAPTCHA_MODE/);
    expect(parseEnv({ ...base, CAPTCHA_MODE: "invisible" }).CAPTCHA_MODE).toBe("invisible");
  });
});
