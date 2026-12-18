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
    {
      href: "/settings",
      label: "nav.settings",
      children: [{ href: "/settings/security", label: "nav.security" }],
    },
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

  test("an item with children opens a second layer; Back returns to the first", () => {
    open();
    const more = dialog().querySelector<HTMLButtonElement>('button[aria-label="Open Settings"]');
    act(() => more?.click());
    expect(dialog().textContent).toContain("Security");
    const back = [...dialog().querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Back"),
    );
    expect(document.activeElement).toBe(back);
    act(() => back?.click());
    expect(dialog().textContent).toContain("Records");
    expect(document.activeElement).toBe(
      dialog().querySelector('button[aria-label="Open Settings"]'),
    );
  });

  test("following a link in a layer resets it, so the drawer reopens at the top", () => {
    open();
    act(() =>
      dialog().querySelector<HTMLButtonElement>('button[aria-label="Open Settings"]')?.click(),
    );
    const link = [...dialog().querySelectorAll("a")].find((a) => a.textContent === "Security");
    link?.addEventListener("click", (e) => e.preventDefault());
    act(() => link?.click());
    act(() => menu()?.click());
    expect(dialog().querySelector('button[aria-label="Open Settings"]')).not.toBeNull();
    expect(
      [...dialog().querySelectorAll("button")].some((b) => b.textContent?.includes("Back")),
    ).toBe(false);
  });
});
