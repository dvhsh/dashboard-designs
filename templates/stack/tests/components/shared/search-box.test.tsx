/**
 * @file search-box.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests SearchBox: an older response never replaces a newer one, the older request
 *   is aborted, and an aborted request is not an error.
 * @whererun [SERVER]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, test, vi } from "vitest";
import { AnnouncerRegion } from "@/components/shared/announcer-region";
import { SearchBox } from "@/components/shared/search-box";
import { ANNOUNCER_REGION_ID } from "@/lib/feedback/announce";
import { act, render } from "../../_helpers/render";

type Pending = { q: string; signal: AbortSignal; resolve: (titles: string[]) => void };

const pending: Pending[] = [];

const stubFetch = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init: RequestInit) => {
      const q = new URL(url, "http://x").searchParams.get("q") ?? "";
      return new Promise<Response>((resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        pending.push({
          q,
          signal: init.signal as AbortSignal,
          resolve: (titles) =>
            resolve(Response.json({ items: titles.map((t) => ({ id: t, title: t })) })),
        });
      });
    }),
  );

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

const type = (input: HTMLInputElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const r = render(
    <QueryClientProvider client={client}>
      <AnnouncerRegion />
      <SearchBox />
    </QueryClientProvider>,
  );
  return { ...r, input: r.container.querySelector("input") as HTMLInputElement };
};

afterEach(() => {
  pending.length = 0;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SearchBox", () => {
  test("stale responses never render", async () => {
    stubFetch();
    const r = mount();
    await type(r.input, "ab");
    await wait(300);
    await type(r.input, "abc");
    await wait(300);
    expect(pending.map((p) => p.q)).toEqual(["ab", "abc"]);
    expect(pending[0]?.signal.aborted).toBe(true);
    await act(async () => pending[1]?.resolve(["abc result"]));
    await act(async () => pending[0]?.resolve(["ab result"]));
    await wait(0);
    expect(r.container.textContent).toContain("abc result");
    expect(r.container.textContent).not.toContain("ab result");
    r.unmount();
  });

  test("abort is not an error", async () => {
    stubFetch();
    const error = vi.spyOn(console, "error");
    const r = mount();
    await type(r.input, "ab");
    await wait(300);
    await type(r.input, "abc");
    await wait(300);
    await act(async () => pending[1]?.resolve([]));
    await wait(0);
    expect(r.container.textContent).toContain("No results");
    expect(error).not.toHaveBeenCalled();
    r.unmount();
  });

  test("clearing the box clears the results", async () => {
    stubFetch();
    const r = mount();
    await type(r.input, "inv");
    await wait(300);
    await act(async () => pending[0]?.resolve(["inv result"]));
    await wait(0);
    expect(r.container.textContent).toContain("inv result");
    await type(r.input, "");
    await wait(300);
    expect(r.container.textContent).not.toContain("inv result");
    r.unmount();
  });

  test("announces the result count and shows a failed search", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    const r = mount();
    await type(r.input, "x");
    await wait(300);
    await wait(50);
    expect(
      r.container.querySelector('[role="alert"]:not(#announcer-alert)')?.textContent,
    ).toContain("Search failed");
    r.unmount();
    stubFetch();
    const r2 = mount();
    await type(r2.input, "y");
    await wait(300);
    await act(async () => pending[0]?.resolve(["y1", "y2"]));
    await wait(150);
    expect(document.getElementById(ANNOUNCER_REGION_ID)?.textContent).toBe("2 results");
    r2.unmount();
  });
});
