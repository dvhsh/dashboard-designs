/**
 * @file tab-bar.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TabBar: only tab items, at most four, the current page (or one below it) marked.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { TabBar } from "@/components/shared/tab-bar";
import { render } from "../../_helpers/render";

let pathname = "/overview";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));
vi.mock("@/constants/nav", () => ({
  NAV: [
    { href: "/overview", label: "nav.overview", tab: true },
    { href: "/records", label: "nav.records", tab: true },
    { href: "/help", label: "nav.help" },
    { href: "/settings", label: "nav.settings", tab: true },
    { href: "/a", label: "nav.overview", tab: true },
    { href: "/b", label: "nav.overview", tab: true },
  ],
}));

afterEach(() => {
  document.body.innerHTML = "";
});

const links = () => [...document.querySelectorAll("a")];

describe("TabBar", () => {
  test("shows the first four tab items only", () => {
    render(<TabBar />);
    expect(links().map((a) => a.getAttribute("href"))).toEqual([
      "/overview",
      "/records",
      "/settings",
      "/a",
    ]);
  });

  test("marks the current section, including pages below it", () => {
    pathname = "/settings/security";
    render(<TabBar />);
    expect(
      links()
        .find((a) => a.getAttribute("aria-current") === "page")
        ?.getAttribute("href"),
    ).toBe("/settings");
  });
});
