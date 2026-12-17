/**
 * @file logger.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workers logger: one redacted JSON line per call through console.log, collected by Workers Logs.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import { redactObject } from "@/lib/observability/redact";
import type { LogFn, Logger } from "@/lib/observability/types";
import { scrubSecrets } from "@/utils/scrub-secrets";

const LEVELS = ["trace", "debug", "info", "warn", "error", "fatal"] as const;
type Level = (typeof LEVELS)[number];

/** pino's error shape, so log queries work the same on both targets. */
const serializeError = (err: Error): Record<string, unknown> => ({
  type: err.name,
  message: scrubSecrets(err.message),
  stack: err.stack === undefined ? undefined : scrubSecrets(err.stack),
  ...(err.cause === undefined ? {} : { cause: err.cause }),
});

/**
 * A logger with the same redaction as the pino logger on Coolify.
 * @param bindings Fields added to every line.
 * @param sink Where a line goes. console.log by default; Workers Logs picks it up.
 * @param level Lowest level written; "silent" writes nothing.
 */
export const consoleLogger = (
  bindings: Record<string, unknown> = {},
  // biome-ignore lint/suspicious/noConsole: Workers Logs collects console output; this is the logger.
  sink: (line: string) => void = console.log,
  level: string = env.LOG_LEVEL,
): Logger => {
  const floor = LEVELS.indexOf(level as Level);
  const write =
    (name: Level): LogFn =>
    (first: object | string, msg?: string) => {
      if (floor === -1 || LEVELS.indexOf(name) < floor) return;
      try {
        const fields = typeof first === "string" ? {} : { ...first };
        const text = typeof first === "string" ? first : (msg ?? "");
        const { err, ...rest } = fields as { err?: unknown } & Record<string, unknown>;
        const line = {
          level: name,
          time: Date.now(),
          ...redactObject({ ...bindings, ...rest }),
          ...(err === undefined
            ? {}
            : { err: redactObject(err instanceof Error ? serializeError(err) : err) }),
          msg: scrubSecrets(text),
        };
        sink(JSON.stringify(line));
      } catch {
        // A log call must never break the request it describes.
      }
    };
  return {
    trace: write("trace"),
    debug: write("debug"),
    info: write("info"),
    warn: write("warn"),
    error: write("error"),
    fatal: write("fatal"),
    child: (more) => consoleLogger({ ...bindings, ...more }, sink, level),
  };
};

/** The shared logger. */
export const logger: Logger = consoleLogger();
