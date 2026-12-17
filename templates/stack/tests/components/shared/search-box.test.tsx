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
import { SearchBox } from "@/components/shared/search-box";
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
});
