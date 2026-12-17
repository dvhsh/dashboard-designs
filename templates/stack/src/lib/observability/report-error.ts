/**
 * @file report-error.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The one server-side error sink. Logs through pino; never throws into the caller.
 * @whererun [SERVER]
 */

import { logger } from "@/lib/observability/logger";
import { metrics } from "@/lib/observability/metrics";
import type { Logger, ReportLevel } from "@/lib/observability/types";

/** How bad it is. `fatal` is for the process guards. */
export type { ReportLevel };

const describe = (err: unknown): string => {
  if (err instanceof Error) return err.message || err.name;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err) ?? String(err);
  } catch {
    // A value JSON cannot serialize (a cycle, a BigInt) falls back to String().
    return String(err);
  }
};

/**
 * Report an error. The logger redacts the error and context. Add a remote sink (Sentry, a
 * telemetry service) here, never at call sites. Never throws.
 * @param level warn, error or fatal.
 * @param err Anything thrown.
 * @param context Request id, route and other fields worth searching by. No secrets.
 * @param log Logger, injectable for tests.
 */
export const reportError = (
  level: ReportLevel,
  err: unknown,
  context: Record<string, unknown> = {},
  log: Logger = logger,
): void => {
  try {
    metrics.recordError(level);
    log[level]({ err, ...context }, describe(err));
  } catch {
    // Reporting must never break the request or process it reports on.
  }
};
