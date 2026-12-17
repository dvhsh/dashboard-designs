/**
 * @file logger.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workers console logger: one JSON line, redacted, levels and child bindings.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { consoleLogger } from "@/lib/observability/logger";

const capture = (level = "trace") => {
  const lines: Record<string, unknown>[] = [];
  const log = consoleLogger({}, (line) => lines.push(JSON.parse(line)), level);
  return { log, lines };
};

describe("consoleLogger", () => {
  test("writes one JSON line with level, time and message", () => {
    const { log, lines } = capture();
    log.info({ a: 1 }, "hello");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: "info", msg: "hello", a: 1 });
    expect(typeof lines[0]?.time).toBe("number");
  });

  test("censors secret fields and scrubs the message", () => {
    const { log, lines } = capture();
    log.warn({ headers: { authorization: "Bearer abcdefgh1234" } }, "token=abc failed");
    expect(JSON.stringify(lines[0])).not.toContain("abcdefgh1234");
    expect(lines[0]?.msg).not.toContain("abc failed");
  });

  test("a message alone is fine", () => {
    const { log, lines } = capture();
    log.error("boom");
    expect(lines[0]).toMatchObject({ level: "error", msg: "boom" });
  });

  test("child merges bindings into every line", () => {
    const { log, lines } = capture();
    log.child({ requestId: "r1" }).child({ route: "x" }).info("hi");
    expect(lines[0]).toMatchObject({ requestId: "r1", route: "x", msg: "hi" });
  });

  test("lines below the level are dropped", () => {
    const { log, lines } = capture("warn");
    log.info("no");
    log.debug("no");
    log.warn("yes");
    expect(lines.map((l) => l.msg)).toEqual(["yes"]);
  });

  test("errors keep name, message and stack", () => {
    const { log, lines } = capture();
    log.error({ err: new TypeError("bad") }, "failed");
    expect(lines[0]?.err).toMatchObject({ type: "TypeError", message: "bad" });
  });

  test("a sink that throws never throws out", () => {
    const log = consoleLogger({}, () => {
      throw new Error("sink");
    });
    expect(() => log.error("x")).not.toThrow();
  });
});
