/**
 * @file instrumentation.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Boot hook: parses env at start-up, adds report-only process guards, reports every request error.
 * @whererun [SERVER]
 */

import type { Instrumentation } from "next";

/**
 * Runs once when the server boots. Importing env parses it now, so a bad config fails the
 * container at start instead of on the first request.
 * The guards only report: never exit from here, or one bad promise becomes a crash loop.
 */
export const register = async (): Promise<void> => {
  await import("@/lib/env");
  // This exact block shape lets Next drop the Node-only import from the Edge bundle.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installProcessGuards } = await import("@/lib/observability/process-guards");
    installProcessGuards();
  }
};

/**
 * Every uncaught error from a render, route handler or server action. Headers stay out of the
 * report; only the validated request id is read from them, and the query string is dropped.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  // Same block shape as register(), so the Edge bundle never resolves pino.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { reportError } = await import("@/lib/observability/report-error");
    const { requestIdFrom } = await import("@/lib/observability/request-id");
    const { env } = await import("@/lib/env");
    const { stripQuery } = await import("@/utils/scrub-secrets");
    reportError("error", err, {
      path: stripQuery(request.path),
      method: request.method,
      requestId: env.TRUST_REQUEST_ID ? requestIdFrom(request.headers) : undefined,
      routePath: context.routePath,
      routeType: context.routeType,
    });
  }
};
