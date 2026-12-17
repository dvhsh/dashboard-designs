/**
 * @file types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The logger and metrics seams. Shared code depends on these types; each deploy target supplies logger.ts and metrics.ts.
 * @whererun [SERVER]
 */

/** Severity for the one server error sink. */
export type ReportLevel = "warn" | "error" | "fatal";

/** One log call: fields first, then the message; or a message alone. */
export type LogFn = {
  (obj: object, msg?: string): void;
  (msg: string): void;
};

/** What shared code needs from a logger. pino fits it; so does the Workers console logger. */
export type Logger = {
  trace: LogFn;
  debug: LogFn;
  info: LogFn;
  warn: LogFn;
  error: LogFn;
  fatal: LogFn;
  /** A logger that adds `bindings` to every line. */
  child: (bindings: Record<string, unknown>) => Logger;
};

/** What routes and the error sink record. */
export type Metrics = {
  /**
   * One finished request.
   * @param route The route's declared name, never the raw path (ids would explode the series).
   */
  recordRequest: (route: string, method: string, status: number, seconds: number) => void;
  recordError: (level: ReportLevel) => void;
};
