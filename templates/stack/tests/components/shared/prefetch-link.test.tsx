/**
 * @file prefetch-link.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests PrefetchLink: the route and its data are prefetched once, on the first hover
 *   or touch, and not on mount.
 * @whererun [SERVER]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, test, vi } from "vitest";
import { act, render } from "../../_helpers/render";

const prefetch = vi.fn();
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch }),
}));

const { PrefetchLink } = await import("@/components/shared/prefetch-link");

const fire = (el: Element, type: string) =>
  act(() => {
    el.dispatchEvent(new Event(type, { bubbles: true }));
  });

describe("PrefetchLink", () => {
  test("prefetches once on hover or touch", () => {
    const client = new QueryClient();
    const queryFn = vi.fn(async () => [1]);
    const r = render(
      <QueryClientProvider client={client}>
        <PrefetchLink href="/overview" query={{ queryKey: ["reports"], queryFn }}>
          Reports
        </PrefetchLink>
      </QueryClientProvider>,
    );
    const a = r.container.querySelector("a") as HTMLAnchorElement;
    expect(prefetch).not.toHaveBeenCalled();
    fire(a, "pointerover");
    fire(a, "touchstart");
    fire(a, "pointerover");
    expect(prefetch).toHaveBeenCalledTimes(1);
    expect(prefetch).toHaveBeenCalledWith("/overview");
    expect(queryFn).toHaveBeenCalledTimes(1);
    r.unmount();
  });
});
