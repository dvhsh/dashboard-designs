/**
 * @file scrub-secrets.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Credential scrubbing in free text and query stripping.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { scrubSecrets, stripQuery } from "@/utils/scrub-secrets";

describe("scrubSecrets", () => {
  test("masks auth scheme credentials but keeps prose", () => {
    expect(scrubSecrets("Authorization: Bearer abcdefgh1234")).toBe(
      "Authorization: Bearer [Redacted]",
    );
    expect(scrubSecrets("Basic auth failed")).toBe("Basic auth failed");
  });

  test("masks secret JSON fields and query parameters", () => {
    expect(scrubSecrets('{"password":"hunter2","user":"a"}')).toBe(
      '{"password":"[Redacted]","user":"a"}',
    );
    expect(scrubSecrets("/cb?token=abc&a=1")).toBe("/cb?token=[Redacted]&a=1");
    expect(scrubSecrets("/cb%3Fapi_key%3Dabc")).toBe("/cb%3Fapi_key%3D[Redacted]");
  });
});

describe("scrubSecrets in stack traces and browser text", () => {
  test("keeps git@ remotes but masks every other address", () => {
    expect(scrubSecrets("clone git@github.com:o/r.git failed")).toBe(
      "clone git@github.com:o/r.git failed",
    );
    expect(scrubSecrets("ssh://git@gitlab.example.com/o/r")).toBe(
      "ssh://git@gitlab.example.com/o/r",
    );
    expect(scrubSecrets("from xgit@mail.example.com")).not.toContain("xgit@");
    expect(scrubSecrets("from jane.git@mail.example.com")).not.toContain("jane.git@");
    expect(scrubSecrets("from Git@mail.example.com")).not.toContain("Git@");
    expect(scrubSecrets("from joségit@mail.example.com")).not.toContain("git@mail");
    expect(scrubSecrets("from ana~git@corp.com")).not.toContain("git@corp");
    expect(scrubSecrets("from ünigit@corp.com")).not.toContain("git@corp");
  });

  test("masks email addresses", () => {
    expect(scrubSecrets("no account for jane.doe+x@mail.example.com, sorry")).toBe(
      "no account for [Redacted], sorry",
    );
  });

  test("masks name=value secrets mid-line, after a space, comma, semicolon or parenthesis", () => {
    expect(scrubSecrets("login failed password=hunter2 user=1")).toBe(
      "login failed password=[Redacted] user=1",
    );
    expect(scrubSecrets("opts(token=abc123,x=1);secret=s")).toBe(
      "opts(token=[Redacted],x=1);secret=[Redacted]",
    );
    expect(scrubSecrets('password=a [token=b] "secret=c"')).toBe(
      'password=[Redacted] [token=[Redacted]] "secret=[Redacted]"',
    );
  });

  test("a long hostile run without an address stays fast", () => {
    const started = performance.now();
    scrubSecrets(`a@${"a.".repeat(50_000)}`);
    scrubSecrets("a".repeat(100_000));
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("stripQuery", () => {
  test("drops query and fragment", () => {
    expect(stripQuery("/a?b=1#c")).toBe("/a");
    expect(stripQuery("/a#c")).toBe("/a");
    expect(stripQuery("/a")).toBe("/a");
  });
});
