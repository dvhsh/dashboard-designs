/**
 * @file virtual-list.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests VirtualList: short lists render every row; long ones render a window.
 * @whererun [SERVER]
 */

import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { VirtualList } from "@/components/shared/virtual-list";
import { render } from "../../_helpers/render";

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `r${i}` }));

const list = (n: number) => (
  <VirtualList items={items(n)} getKey={(r) => r.id} renderItem={(r) => r.id} label="Rows" />
);

// jsdom has no layout: the scroll box is 440px tall and each row measures 44px.
const height = Object.getOwnPropertyDescriptor(Element.prototype, "clientHeight");
const offset = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
beforeAll(() => {
  Object.defineProperty(Element.prototype, "clientHeight", { configurable: true, get: () => 440 });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get: () => 44,
  });
});
afterAll(() => {
  if (height) Object.defineProperty(Element.prototype, "clientHeight", height);
  if (offset) Object.defineProperty(HTMLElement.prototype, "offsetHeight", offset);
});

describe("VirtualList", () => {
  test("renders all rows at or below the limit", () => {
    const r = render(list(100));
    expect(r.container.querySelectorAll("li")).toHaveLength(100);
    r.unmount();
  });

  test("renders a window, not every row, above the limit", () => {
    const r = render(list(500));
    const rows = r.container.querySelectorAll("li").length;
    expect(rows).toBeGreaterThan(0);
    expect(rows).toBeLessThan(100);
    expect(r.container.querySelector("ul")?.getAttribute("aria-label")).toBe("Rows");
    r.unmount();
  });
});
