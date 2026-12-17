/**
 * @file env.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Parses process.env once at boot and fails loudly on bad config.
 * @whererun [SERVER]
 */

import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  APP_URL: z.url(),
});

/** Validated environment. Add a key here and to .env.example together. */
export type Env = z.infer<typeof schema>;

/**
 * Validate an env source.
 * @param source Usually process.env.
 * @returns The typed env.
 * @throws Error listing every missing or invalid key, so one deploy shows all problems.
 */
export const parseEnv = (source: Record<string, string | undefined>): Env => {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `${issue.path.join(".")}: ${issue.message}`,
  );
  throw new Error(`Invalid environment:\n${problems.join("\n")}`);
};

/** The app's validated env. Import this, never process.env. */
export const env = parseEnv(process.env);
