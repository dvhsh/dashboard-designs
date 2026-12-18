/**
 * @file shared-element.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description sharedName: one stable, CSS-safe name per item, so the list and the page match.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { sharedName } from "@/components/shared/shared-element";

describe("sharedName", () => {
  test("joins kind and id, replacing what a CSS ident cannot hold", () => {
    expect(sharedName("help", "getting started/2.0")).toBe("help-getting-started-2-0");
  });

  test("the same item gives the same name on both ends", () => {
    expect(sharedName("help", "faq")).toBe(sharedName("help", "faq"));
  });
});
