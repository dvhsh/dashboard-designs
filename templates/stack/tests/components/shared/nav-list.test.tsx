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
    { href: "/overview", label: "nav.overview" },
    { href: "/records", label: "nav.records" },
  ],
}));

// Unmount every root: a root left mounted can run React work after jsdom is torn down.
const views: { unmount: () => void }[] = [];
const mount = (ui: Parameters<typeof render>[0]) => views.push(render(ui));

afterEach(() => {
  for (const v of views.splice(0)) v.unmount();
  document.body.innerHTML = "";
});

const current = () =>
  [...document.querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent);

describe("NavList", () => {
  test("marks only the current page", () => {
    pathname = "/overview";
    mount(<NavList />);
    expect(current()).toEqual(["Overview"]);
  });

  test("marks the section for a nested path", () => {
    pathname = "/records/12";
    mount(<NavList />);
    expect(current()).toEqual(["Records"]);
  });

  test("a link click calls onNavigate", () => {
    pathname = "/overview";
    const onNavigate = vi.fn();
    mount(<NavList onNavigate={onNavigate} />);
    const link = [...document.querySelectorAll("a")].find((a) => a.textContent === "Records");
    link?.addEventListener("click", (e) => e.preventDefault());
    act(() => link?.click());
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
