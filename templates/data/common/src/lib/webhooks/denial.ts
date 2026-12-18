/**
 * @file denial.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Picks the message the webhooks page shows when the caller may not list endpoints: a missing workspace keeps its own key, a role refusal says who may manage webhooks.
 * @whererun [SERVER]
 */

import type { AppError } from "@/lib/errors";

/**
 * The message key for a FORBIDDEN from listEndpoints.
 * @param error The refusal.
 * @returns A specific key the error carries, or the webhooks role rule for a bare FORBIDDEN.
 */
export const denialKey = (error: AppError): string =>
  error.message === `errors.${error.code}` ? "webhooks.errors.role" : error.message;
