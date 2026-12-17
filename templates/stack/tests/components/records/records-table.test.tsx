/**
 * @file records-table.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the records list: typing resets the page with one history-free write, a key change cancels the old request, old rows stay while the next page loads.
 * @whererun [CLIENT]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render } from "../../_helpers/render";

const push = vi.fn();
const replace = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, prefetch: vi.fn() }),
  usePathname: () => "/records",
  useSearchParams: () => new URLSearchParams(search),
}));

const { RecordsTable } = await import("@/components/records/records-table");

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));
const row = (id: string) => ({
  id,
  title: `T ${id}`,
  kind: "Alert",
  amount: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
});

type Pending = { url: string; signal: AbortSignal; resolve: (rows: string[]) => void };
const pending: Pending[] = [];
const stubFetch = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (url: string, init: { signal: AbortSignal }) =>
        new Promise<Response>((res) =>
          pending.push({
            url,
            signal: init.signal,
            resolve: (ids) =>
              res(Response.json({ rows: ids.map(row), total: 100, page: 1, size: 25 })),
          }),
        ),
    ),
  );

const mounted: { unmount: () => void }[] = [];
afterEach(() => {
  for (const m of mounted.splice(0)) m.unmount();
  pending.splice(0);
  push.mockReset();
  replace.mockReset();
  vi.unstubAllGlobals();
});

const mount = (qs: string) => {
  search = qs;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = () => (
    <QueryClientProvider client={client}>
      <RecordsTable />
    </QueryClientProvider>
  );
  const view = render(ui());
  mounted.push(view);
  const go = (next: string) => {
    search = next;
    view.rerender(ui());
  };
  return { ...view, go };
};

describe("RecordsTable", () => {
  test("typing writes q once with replace and drops the page", async () => {
    stubFetch();
    const { container } = mount("page=4");
    const input = container.querySelector("input[type='search']") as HTMLInputElement;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    for (const v of ["i", "in", "inv"]) {
      act(() => {
        setValue?.call(input, v);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    await wait(300);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/records?q=inv", { scroll: false });
    expect(push).not.toHaveBeenCalled();
  });

  test("a new page cancels the old request and keeps old rows while loading", async () => {
    stubFetch();
    const view = mount("");
    await wait(10);
    pending[0]?.resolve(["a", "b"]);
    await wait(10);
    expect(view.container.textContent).toContain("T a");

    view.go("page=2");
    await wait(10);
    view.go("page=3");
    await wait(10);
    const two = pending.find((p) => p.url.includes("page=2"));
    expect(two?.signal.aborted).toBe(true);
    expect(view.container.textContent).toContain("T a");
    expect(view.container.querySelector("table")?.getAttribute("aria-busy")).toBe("true");

    pending.find((p) => p.url.includes("page=3"))?.resolve(["c"]);
    await wait(10);
    expect(view.container.textContent).toContain("T c");
    expect(view.container.textContent).not.toContain("T a");
  });
});
