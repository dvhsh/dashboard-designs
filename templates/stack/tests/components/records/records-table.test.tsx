/**
 * @file records-table.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the records list: typing resets the page with one history-free write, a key change cancels the old request, old rows stay while the next page loads.
 * @whererun [CLIENT]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, test, vi } from "vitest";
import { UNDO_TIMEOUT_MS } from "@/constants/motion";
import { getToasts, resetToasts } from "@/lib/feedback/toast-store";
import { act, render } from "../../_helpers/render";

const push = vi.fn();
const replace = vi.fn();
let search = "";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, replace, prefetch: vi.fn(), refresh: vi.fn() }),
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

type Pending = {
  url: string;
  signal: AbortSignal;
  resolve: (rows: string[], page?: number) => void;
};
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
            resolve: (ids, page = 1) =>
              res(
                Response.json({ rows: ids.map(row), total: ids.length ? 2000 : 0, page, size: 25 }),
              ),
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
  const type = (input: HTMLInputElement, values: string[]) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    for (const v of values) {
      act(() => {
        setValue?.call(input, v);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
  };
  const box = (c: HTMLElement) => c.querySelector("input[type='search']") as HTMLInputElement;

  test("a new search pushes one entry and drops the page; edits to it replace", async () => {
    stubFetch();
    const view = mount("page=4");
    type(box(view.container), ["i", "in", "inv"]);
    await wait(300);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/records?q=inv", { scroll: false });
    expect(replace).not.toHaveBeenCalled();
    view.go("q=inv");
    type(box(view.container), ["invo"]);
    await wait(300);
    expect(replace).toHaveBeenCalledWith("/records?q=invo", { scroll: false });
    expect(push).toHaveBeenCalledTimes(1);
  });

  test("Clear filters empties the box and the search stays cleared", async () => {
    stubFetch();
    const view = mount("q=zzz");
    await wait(10);
    pending[0]?.resolve([]);
    await wait(10);
    const clear = [...view.container.querySelectorAll("button")].find(
      (b) => b.textContent === "Clear filters",
    );
    act(() => clear?.click());
    expect(push).toHaveBeenLastCalledWith("/records");
    view.go("");
    await wait(300);
    expect(box(view.container).value).toBe("");
    expect(replace).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledTimes(1);
  });

  test("a date filter that matches nothing offers Clear filters, not the first-use message", async () => {
    stubFetch();
    const view = mount("createdFrom=2026-12-12&createdTo=2026-12-18");
    await wait(10);
    pending[0]?.resolve([]);
    await wait(10);
    expect(view.container.textContent).not.toContain("No records yet");
    const clear = [...view.container.querySelectorAll("button")].find(
      (b) => b.textContent === "Clear filters",
    );
    act(() => clear?.click());
    expect(push).toHaveBeenLastCalledWith("/records");
  });

  test("back and forward update the box without writing the URL", async () => {
    stubFetch();
    const view = mount("q=alpha");
    view.go("q=beta");
    await wait(300);
    expect(box(view.container).value).toBe("beta");
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  test("a page past the end is rewritten to the page the server clamped to", async () => {
    stubFetch();
    mount("page=999");
    await wait(10);
    pending[0]?.resolve(["z"], 80);
    await wait(10);
    expect(replace).toHaveBeenCalledWith("/records?page=80", { scroll: false });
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

  test("Delete hides the row, offers Undo, then deletes on the server", async () => {
    stubFetch();
    const view = mount("");
    await wait(10);
    pending[0]?.resolve(["a", "b"]);
    await wait(10);
    vi.useFakeTimers();
    const del = view.container.querySelector(
      "button[aria-label='Delete T a']",
    ) as HTMLButtonElement;
    act(() => del.click());
    expect(view.container.textContent).not.toContain("T a");
    expect(getToasts()[0]?.message).toBe("T a deleted");
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS));
    vi.useRealTimers();
    // The delete runs through useMutation, which starts the request on a later tick.
    await act(() => wait(10));
    expect(vi.mocked(fetch)).toHaveBeenCalledWith("/api/records/a", { method: "DELETE" });
    act(() => resetToasts());
  });
});

describe("RecordsTable created filter", () => {
  test("a one-sided date filter shows and clears", () => {
    stubFetch();
    const { container } = mount("createdFrom=2026-03-01");
    expect(container.textContent).toContain("From Mar 1, 2026");
    const clear = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Clear dates",
    ) as HTMLButtonElement;
    act(() => clear.click());
    expect(push.mock.calls.at(-1)?.[0]).not.toContain("createdFrom");
  });
});
