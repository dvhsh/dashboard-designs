/**
 * @file logger.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's pino logger. Secrets, cookies, keys and emails are censored at any depth and scrubbed from text.
 * @whererun [SERVER]
 */

import pino from "pino";
import { REDACT_CENSOR, REDACT_PATHS } from "@/constants/observability";
import { env } from "@/lib/env";
import { redactObject } from "@/lib/observability/redact";
import { scrubSecrets } from "@/utils/scrub-secrets";

/**
 * Logger options without a destination, so tests build a logger with the real redaction.
 * Three layers: the formatter redacts every object at any depth, the `err` serializer keeps
 * pino's error shape then redacts it, and the `logMethod` hook scrubs string arguments.
 * `redact.paths` runs last and catches fields added by child bindings.
 * @param level Lowest level written.
 */
export const buildLoggerOptions = (level: string = env.LOG_LEVEL): pino.LoggerOptions => ({
  level,
  redact: { paths: REDACT_PATHS, censor: REDACT_CENSOR },
  serializers: { err: (err: unknown) => redactObject(pino.stdSerializers.err(err as Error)) },
  formatters: {
    // Runs before serializers: leave `err` raw so its serializer keeps the `type` field.
    log: (object) => {
      if (!("err" in object)) return redactObject(object);
      const { err, ...rest } = object;
      return { ...redactObject(rest), err };
    },
  },
  hooks: {
    logMethod(args, method) {
      // Format arguments after the first skip the formatter, so they are redacted here.
      const clean = args.map((arg, i) =>
        typeof arg === "string" ? scrubSecrets(arg) : i > 0 ? redactObject(arg) : arg,
      );
      return method.apply(this, clean as Parameters<typeof method>);
    },
  },
});

/** The shared logger: JSON lines to stdout, pretty-printed in development. */
export const logger = pino({
  ...buildLoggerOptions(),
  ...(env.NODE_ENV === "development"
    ? { transport: { target: "pino-pretty", options: { translateTime: "SYS:HH:MM:ss" } } }
    : {}),
});
