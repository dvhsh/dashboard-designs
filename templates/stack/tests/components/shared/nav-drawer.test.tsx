/**
 * @file nav-drawer.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Nav drawer: Menu opens it, a page change closes it, and focus goes back to Menu.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NavDrawer } from "@/components/shared/nav-drawer";
import { act, render, stubDialog, stubMedia } from "../../_helpers/render";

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

beforeEach(() => {
  stubDialog();
  stubMedia();
  pathname = "/overview";
});
afterEach(() => {
  document.body.innerHTML = "";
});

const menu = () => document.querySelector<HTMLButtonElement>('button[aria-label="Menu"]');
const dialog = () => document.querySelector("dialog") as HTMLDialogElement;

const open = () => {
  const view = render(<NavDrawer />);
  menu()?.focus();
  act(() => menu()?.click());
  return view;
};

describe("NavDrawer", () => {
  test("Menu opens the drawer with the nav links", () => {
    open();
    expect(dialog().hasAttribute("open")).toBe(true);
    expect(menu()?.getAttribute("aria-expanded")).toBe("true");
    expect(dialog().textContent).toContain("Records");
  });

  test("closes on navigation and returns focus to Menu", () => {
    const view = open();
    pathname = "/records";
    view.rerender(<NavDrawer />);
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(menu());
  });

  test("a link click closes it", () => {
    open();
    const link = [...dialog().querySelectorAll("a")].find((a) => a.textContent === "Records");
    link?.addEventListener("click", (e) => e.preventDefault());
    act(() => link?.click());
    expect(dialog().hasAttribute("open")).toBe(false);
  });
});
