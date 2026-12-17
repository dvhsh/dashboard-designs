/**
 * @file announce.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description announce without a document is a no-op that returns a no-op clear.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { announce } from "@/lib/feedback/announce";

describe("announce", () => {
  test("is a no-op without a document", () => {
    const clear = announce("Saved");
    expect(typeof clear).toBe("function");
    expect(() => clear()).not.toThrow();
  });
});
