/**
 * @file allowlist.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests allowlist filtering and stale entries.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { applyAllowlist } from "../../templates/stack/tests/architecture/rules/allowlist";

const v = (path: string) => ({ rule: "r", path, message: `${path} bad` });

describe("applyAllowlist", () => {
  test("allowlist drops allowed and reports stale", () => {
    expect(
      applyAllowlist("r", [v("a"), v("c")], { a: "why", b: "why" }),
    ).toEqual([
      v("c"),
      {
        rule: "stale-allowlist",
        path: "b",
        message:
          "b is allowlisted for r but no longer violates it: remove the entry",
      },
    ]);
  });

  test("empty reason fails", () => {
    expect(applyAllowlist("r", [v("a")], { a: " " })[0]?.message).toMatch(
      /needs a reason/,
    );
  });
});
