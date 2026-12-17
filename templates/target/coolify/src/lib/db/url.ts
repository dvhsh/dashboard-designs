/**
 * @file url.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Where the database lives on Coolify: DATABASE_URL.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";

/** The database connection string. env.ts requires DATABASE_URL on Coolify. */
export const databaseUrl = (): string => env.DATABASE_URL ?? "";
