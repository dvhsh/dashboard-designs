/**
 * @file env.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Parses process.env once at boot and fails loudly on bad config.
 * @whererun [SERVER]
 */

import { z } from "zod";
import { TARGET } from "@/constants/target";

const NEXT_BUILD = "phase-production-build";

const fields = {
  NODE_ENV: z.enum(["development", "test", "production"]),
  APP_URL: z.url(),
  /**
   * mongodb://host/dbname or postgres://user:pass@host/dbname. Required on Coolify; on Cloudflare
   * the database comes from a binding (D1 or Hyperdrive). Tests use an in-memory database.
   */
  DATABASE_URL: z.url().optional(),
  /** Signs session cookies and tokens. 32+ random characters: `openssl rand -base64 32`. */
  BETTER_AUTH_SECRET: z.string().min(32),
  /** Cache, rate limits and other short-lived keys. Required in production; memory store otherwise. */
  REDIS_URL: z.url().optional(),
  /** Bearer secret for cron and service routes. Unset means those routes answer 503. */
  CRON_SECRET: z.string().min(32).optional(),
  /** Reuse inbound x-request-id / cf-ray. Only behind a proxy that sets or strips them. */
  TRUST_REQUEST_ID: z.stringbool().default(false),
  /** Where file storage keeps files on Coolify (mount a volume). Unused on Cloudflare (R2). */
  STORAGE_DIR: z.string().min(1).default("./storage"),
  /** Cloudflare account id, for reading Analytics Engine on /admin/metrics. Cloudflare only. */
  CF_ACCOUNT_ID: z.string().min(1).optional(),
  /** API token with Account Analytics Read only. A secret: `wrangler secret put`. Cloudflare only. */
  CF_ANALYTICS_TOKEN: z.string().min(1).optional(),
  /** Lowest level written: fatal, error, warn, info, debug, trace or silent. */
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  /** Resend API key (`re_…`), a secret. Unset outside production: mail is logged, not sent. */
  RESEND_API_KEY: z.string().min(1).optional(),
  /** Sender, on a domain verified at the provider: `App <noreply@example.com>`. */
  MAIL_FROM: z.string().min(3).optional(),
  /** true lets a production server run with no mail key: reset and invite emails are not sent. */
  MAIL_DISABLED: z.stringbool().default(false),
  /** true serves the /motion gallery of every motion component. Off in real deployments. */
  MOTION_GALLERY: z.stringbool().default(false),
  /** Comma list of locales to serve besides English, e.g. `de,fr`. English is always served. */
  I18N_LOCALES: z.string().default("en"),
  /** Where people report accessibility problems: an email or a URL. Shown on /accessibility. */
  A11Y_CONTACT: z.string().min(3).optional(),
  /** Which captcha service guards the public auth forms. Data tier: see src/lib/captcha/. */
  CAPTCHA_PROVIDER: z.string().min(1).default("turnstile"),
  /** true turns on SaaS legal mode: legal pages, cookie consent, age floor and terms acceptance (dashboard-legal). */
  LEGAL: z.stringbool().default(false),
  /** The company or person the legal pages name. Required with LEGAL=true. */
  LEGAL_COMPANY: z.string().min(1).optional(),
  /** Where people send legal and privacy requests: an email. Required with LEGAL=true. */
  LEGAL_CONTACT: z.email().optional(),
  /** A postal address for the legal pages, when the company has one to publish. */
  LEGAL_ADDRESS: z.string().min(3).optional(),
  /** The DMCA agent's contact; LEGAL_CONTACT by default. */
  LEGAL_DMCA_CONTACT: z.string().min(3).optional(),
  /** The youngest age that may sign up. */
  LEGAL_MIN_AGE: z.coerce.number().int().min(13).max(21).default(13),
  /** true when the app charges: adds the refund policy. */
  LEGAL_REFUNDS: z.stringbool().default(false),
  /** Days after a charge in which the refund policy promises a refund. */
  LEGAL_REFUND_DAYS: z.coerce.number().int().min(0).max(365).default(14),
  /** The host on Coolify, for the sub-processor list: `Name|privacy policy link`. */
  LEGAL_HOSTING: z.string().min(1).optional(),
  /** The current terms' effective date; changing it asks everyone to accept again. */
  LEGAL_VERSION: z.iso.date().default("2026-01-01"),
  /** The captcha's public site key. Unset with the secret: no captcha. */
  CAPTCHA_SITE_KEY: z.string().min(1).optional(),
  /** The captcha's secret key, a secret. Set together with CAPTCHA_SITE_KEY. */
  CAPTCHA_SECRET_KEY: z.string().min(1).optional(),
  /** invisible shows the widget only when the service needs the person; interactive always does. */
  CAPTCHA_MODE: z.enum(["invisible", "interactive"]).default("interactive"),
};

const schema = z.object(fields);

type Target = "coolify" | "cloudflare";

/** Keys a target always needs, build included. */
const REQUIRED: Record<Target, (keyof Env)[]> = { coolify: ["DATABASE_URL"], cloudflare: [] };

/** Keys a production server must have. `next build` does not need them. */
const PRODUCTION_ONLY: Record<Target, (keyof Env)[]> = { coolify: ["REDIS_URL"], cloudflare: [] };

/** Validated environment. Add a key here and to .env.example together. */
export type Env = z.infer<typeof schema>;

/** Values used only while `next build` runs with SKIP_ENV_VALIDATION=true. Never secrets. */
const PLACEHOLDERS: Env = {
  NODE_ENV: "production",
  APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgres://placeholder@localhost/placeholder",
  BETTER_AUTH_SECRET: "build-placeholder-not-a-secret-000000",
  TRUST_REQUEST_ID: false,
  LOG_LEVEL: "info",
  STORAGE_DIR: "./storage",
  MAIL_DISABLED: true,
  MOTION_GALLERY: false,
  I18N_LOCALES: "en",
  CAPTCHA_PROVIDER: "turnstile",
  CAPTCHA_MODE: "interactive",
  LEGAL: false,
  LEGAL_MIN_AGE: 13,
  LEGAL_REFUNDS: false,
  LEGAL_REFUND_DAYS: 14,
  LEGAL_VERSION: "2026-01-01",
};

/** Drop unset and blank values so `KEY=` in a .env file counts as missing. */
const present = (source: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(
    Object.keys(fields).flatMap((key) => {
      const value = source[key]?.trim();
      return value ? [[key, value]] : [];
    }),
  );

/**
 * Validate an env source.
 * Production-only keys are not required while `next build` runs.
 * `SKIP_ENV_VALIDATION=true` is honoured only during `next build` and outside production,
 * so a production server can never boot on placeholders.
 * @param source Usually process.env.
 * @param target Deploy target; decides which optional keys are required.
 * @returns The typed env.
 * @throws Error listing every missing or invalid key, so one deploy shows all problems.
 */
export const parseEnv = (
  source: Record<string, string | undefined>,
  target: Target = TARGET,
): Env => {
  const values = present(source);
  if (source.SKIP_ENV_VALIDATION === "true") {
    if (source.NEXT_PHASE !== NEXT_BUILD && source.NODE_ENV === "production")
      throw new Error(
        "Invalid environment:\nSKIP_ENV_VALIDATION is set on a production server: set the real values and unset it",
      );
    return { ...PLACEHOLDERS, ...values } as Env;
  }
  const result = schema.safeParse(values);
  const problems = (result.error?.issues ?? []).map(
    (issue) => `${issue.path.join(".")}: ${issue.message}`,
  );
  for (const key of REQUIRED[target]) if (!values[key]) problems.push(`${key}: required`);
  if (values.RESEND_API_KEY && !values.MAIL_FROM)
    problems.push("MAIL_FROM: required when RESEND_API_KEY is set");
  if (values.CAPTCHA_SITE_KEY && !values.CAPTCHA_SECRET_KEY)
    problems.push("CAPTCHA_SECRET_KEY: required when CAPTCHA_SITE_KEY is set");
  if (values.CAPTCHA_SECRET_KEY && !values.CAPTCHA_SITE_KEY)
    problems.push("CAPTCHA_SITE_KEY: required when CAPTCHA_SECRET_KEY is set");
  if (values.NODE_ENV === "production" && source.NEXT_PHASE !== NEXT_BUILD) {
    for (const key of PRODUCTION_ONLY[target])
      if (!values[key]) problems.push(`${key}: required in production`);
    if (!values.RESEND_API_KEY && !result.data?.MAIL_DISABLED)
      problems.push("RESEND_API_KEY: required in production (or set MAIL_DISABLED=true)");
  }
  if (result.success && problems.length === 0) return result.data;
  throw new Error(`Invalid environment:\n${problems.join("\n")}`);
};

/** The app's validated env. Import this, never process.env. */
export const env = parseEnv(process.env);
