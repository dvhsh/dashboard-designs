/**
 * @file image-placeholder.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests placeholderFor: blur only when Next has blur data for the image.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { placeholderFor } from "@/utils/image-placeholder";

describe("placeholderFor", () => {
  test("blurs only with blur data", () => {
    expect(placeholderFor({ src: "/a.jpg", height: 1, width: 1, blurDataURL: "data:x" })).toBe(
      "blur",
    );
    expect(placeholderFor({ src: "/a.svg", height: 1, width: 1 })).toBe("empty");
    expect(placeholderFor("/remote.jpg", "data:x")).toBe("blur");
    expect(placeholderFor("/remote.jpg")).toBe("empty");
  });
});
