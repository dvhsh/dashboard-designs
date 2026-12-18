/**
 * @file cursor-pager.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the cursor pager: Start, Prev and Next swap the cursor and keep filters.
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

const { CursorPager } = await import("@/components/shared/cursor-pager");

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

describe("CursorPager", () => {
  test("next and prev links swap the cursor and keep filters", () => {
    const c = show("q=a&cursor=c1", <CursorPager nextCursor="c2" prevCursor="c0" />);
    expect(hrefs(c)).toEqual(["/records?q=a", "/records?q=a&before=c0", "/records?q=a&cursor=c2"]);
  });
  test("first page with no next renders nothing", () => {
    expect(show("", <CursorPager nextCursor={null} prevCursor={null} />).innerHTML).toBe("");
  });
});
