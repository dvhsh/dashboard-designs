/**
 * @file schemas.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What the browser may send to /api/client-error and /api/vitals. Shared by the senders and the routes.
 * @whererun [SHARED]
 */

import { z } from "zod";
import { MAX_ERROR_MESSAGE, MAX_PATHNAME, MAX_VITALS } from "@/lib/observability/limits";

export { MAX_ERROR_MESSAGE, MAX_PATHNAME, MAX_VITALS };

/** A browser crash report. */
export const clientErrorSchema = z.object({
  message: z.string().min(1).max(MAX_ERROR_MESSAGE),
  digest: z.string().max(128).optional(),
  pathname: z.string().max(MAX_PATHNAME).optional(),
});

/** One Core Web Vital as the browser measured it. */
export const vitalSchema = z.object({
  metric: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"]),
  rating: z.enum(["good", "needs-improvement", "poor"]),
  value: z.number().finite().nonnegative(),
  navigationType: z.string().max(32).default(""),
});

/** A batch of vitals for one path. */
export const vitalsSchema = z.object({
  pathname: z.string().max(MAX_PATHNAME),
  vitals: z.array(vitalSchema).min(1).max(MAX_VITALS),
});

/** A crash report body. */
export type ClientErrorReport = z.input<typeof clientErrorSchema>;
/** A vital before defaults are applied. */
export type ClientVital = z.input<typeof vitalSchema>;
