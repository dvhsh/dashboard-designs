/**
 * @file logger.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The logger's redaction: censored keys, scrubbed messages, the pino error shape.
 * @whererun [SERVER]
 */

import { Writable } from "node:stream";
import pino from "pino";
import { describe, expect, test } from "vitest";
import { buildLoggerOptions } from "@/lib/observability/logger";

/** A logger with the real options that collects parsed lines. */
const capture = () => {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write: (chunk, _encoding, done) => {
      lines.push(JSON.parse(String(chunk)));
      done();
    },
  });
  return { log: pino(buildLoggerOptions("trace"), stream), lines };
};

describe("logger", () => {
  test("censors sensitive keys at any depth", () => {
    const { log, lines } = capture();
    log.info(
      { headers: { authorization: "Bearer x" }, user: { profile: { email: "a@b.c" } } },
      "hi",
    );
    expect(lines[0]?.headers).toEqual({ authorization: "[Redacted]" });
    expect(lines[0]?.user).toEqual({ profile: { email: "[Redacted]" } });
  });

  test("scrubs credentials out of the message", () => {
    const { log, lines } = capture();
    log.warn("callback /cb?token=abc failed");
    expect(lines[0]?.msg).toBe("callback /cb?token=[Redacted] failed");
  });

  test("errors keep the pino shape, redacted", () => {
    const { log, lines } = capture();
    log.error({ err: Object.assign(new Error("Bearer abcdefgh1234"), { apiKey: "k" }) }, "boom");
    const err = lines[0]?.err as Record<string, unknown>;
    expect(err.type).toBe("Error");
    expect(err.message).toBe("Bearer [Redacted]");
    expect(err.apiKey).toBe("[Redacted]");
  });
});
