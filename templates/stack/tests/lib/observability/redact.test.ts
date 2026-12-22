/**
 * @file redact.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Deep redaction never throws and never leaks sensitive keys.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { isSensitiveKey, redactObject } from "@/lib/observability/redact";

describe("isSensitiveKey", () => {
  test.each(["apiKey", "API-KEY", "x_api_key", "Authorization", "email"])("%s", (key) => {
    expect(isSensitiveKey(key)).toBe(true);
  });

  test("plain keys pass", () => {
    expect(isSensitiveKey("userId")).toBe(false);
  });
});

describe("redactObject", () => {
  test("censors sensitive keys at any depth and scrubs strings", () => {
    const input = {
      a: { b: { apiKey: "k", note: "Bearer abcdefgh1234" } },
      list: [{ email: "e" }],
    };
    expect(redactObject(input)).toEqual({
      a: { b: { apiKey: "[Redacted]", note: "Bearer [Redacted]" } },
      list: [{ email: "[Redacted]" }],
    });
    expect(input.a.b.apiKey).toBe("k");
  });

  test("cycles, depth and binary", () => {
    const loop: Record<string, unknown> = { name: "x" };
    loop.self = loop;
    expect(redactObject(loop)).toEqual({ name: "x", self: "[Circular]" });
    let deep: Record<string, unknown> = { end: true };
    for (let i = 0; i < 20; i++) deep = { next: deep };
    expect(JSON.stringify(redactObject(deep))).toContain("[Truncated]");
    expect(redactObject({ b: new Uint8Array(4) })).toEqual({ b: "[Binary 4 bytes]" });
  });

  test("a throwing getter is censored, not thrown", () => {
    const bad = {
      get boom(): string {
        throw new Error("no");
      },
    };
    expect(() => redactObject(bad)).not.toThrow();
    expect(redactObject({ inner: bad })).toEqual({ inner: "[Redacted]" });
  });

  test("errors keep name, message, stack and cause", () => {
    const error = new Error("token=abc", { cause: new TypeError("inner") });
    const out = redactObject(error) as unknown as Record<string, unknown>;
    expect(out.name).toBe("Error");
    expect(out.message).toBe("token=[Redacted]");
    expect(out.stack).toBeTypeOf("string");
    expect((out.cause as Record<string, unknown>).name).toBe("TypeError");
  });

  test("maps and sets become plain values; dates are kept", () => {
    const when = new Date(0);
    expect(redactObject({ m: new Map([["secret", 1]]), s: new Set([1]), when })).toEqual({
      m: { secret: "[Redacted]" },
      s: [1],
      when,
    });
  });

  test("a URL is scrubbed, a pattern is written out, and an error may have no stack", () => {
    const bare = new Error("x");
    bare.stack = undefined;
    const out = redactObject({
      url: new URL("https://x.dev/?token=abc"),
      pattern: /a+/g,
      bare,
    }) as Record<string, unknown>;
    expect(String(out.url)).not.toContain("abc");
    expect(out.pattern).toBe("/a+/g");
    expect(out.bare).toEqual({ name: "Error", message: "x" });
  });
});
