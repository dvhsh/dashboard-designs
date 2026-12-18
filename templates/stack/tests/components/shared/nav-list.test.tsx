/**
 * @file nav-list.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Nav list: the current page, and pages below it, are marked aria-current.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { NavList } from "@/components/shared/nav-list";
import { act, render } from "../../_helpers/render";

let pathname = "/overview";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));
vi.mock("@/constants/nav", () => ({
  NAV: [
    { href: "/overview", label: "Overview" },
    { href: "/records", label: "Records" },
  ],
}));

afterEach(() => {
  document.body.innerHTML = "";
});

const current = () =>
  [...document.querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent);

describe("NavList", () => {
  test("marks only the current page", () => {
    pathname = "/overview";
    render(<NavList />);
    expect(current()).toEqual(["Overview"]);
  });

  test("marks the section for a nested path", () => {
    pathname = "/records/12";
    render(<NavList />);
    expect(current()).toEqual(["Records"]);
  });

  test("a link click calls onNavigate", () => {
    pathname = "/overview";
    const onNavigate = vi.fn();
    render(<NavList onNavigate={onNavigate} />);
    const link = [...document.querySelectorAll("a")].find((a) => a.textContent === "Records");
    link?.addEventListener("click", (e) => e.preventDefault());
    act(() => link?.click());
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
