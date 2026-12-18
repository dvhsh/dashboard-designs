/**
 * @file offset-pager.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the numbered pager: links carry every other param, page 1 drops the page key, one page renders nothing.
 * @whererun [CLIENT]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "../../_helpers/render";

let search = "";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/records",
  useSearchParams: () => new URLSearchParams(search),
}));

const { OffsetPager } = await import("@/components/shared/offset-pager");

const mounted: { unmount: () => void }[] = [];
const show = (qs: string, ui: ReactNode) => {
  search = qs;
  const view = render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
  mounted.push(view);
  return view.container;
};
const hrefs = (c: HTMLElement) => [...c.querySelectorAll("a")].map((a) => a.getAttribute("href"));
afterEach(() => {
  for (const m of mounted.splice(0)) m.unmount();
});

describe("OffsetPager", () => {
  test("links carry other params; page 1 has no page key", () => {
    const c = show("q=a&page=2", <OffsetPager page={2} total={100} size={25} />);
    const links = hrefs(c);
    expect(links).toContain("/records?q=a");
    expect(links).toContain("/records?q=a&page=3");
    expect(links).toContain("/records?q=a&page=4");
    expect(c.textContent).toContain("Page 2 of 4");
    expect(c.querySelector("[aria-current='page']")?.textContent).toBe("2");
    const labels = [...c.querySelectorAll("a")].map((a) => a.getAttribute("aria-label"));
    expect(labels).toEqual(expect.arrayContaining(["Previous page", "Next page", "Page 3"]));
  });
  test("one page renders nothing", () => {
    expect(show("", <OffsetPager page={1} total={20} size={25} />).innerHTML).toBe("");
  });
});
