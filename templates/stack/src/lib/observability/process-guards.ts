/**
 * @file process-guards.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Last-resort process guards. They report and never exit: an exit turns one bad promise into a crash loop.
 * @whererun [SERVER]
 */

import { reportError } from "@/lib/observability/report-error";

/**
 * Report uncaught exceptions (fatal) and unhandled rejections (error). Node runtime only.
 * @param report Error sink, injectable for tests.
 * @param proc The process to listen on.
 */
export const installProcessGuards = (
  report: typeof reportError = reportError,
  proc: Pick<NodeJS.Process, "on"> = process,
): void => {
  // Workers (nodejs_compat) report NEXT_RUNTIME=nodejs but may lack process.on.
  if (typeof proc.on !== "function") return;
  proc.on("uncaughtException", (err) => {
    report("fatal", err, { kind: "uncaughtException" });
  });
  proc.on("unhandledRejection", (reason) => {
    report("error", reason, { kind: "unhandledRejection" });
  });
};
