/**
 * @file notification-bell.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The bell says how many notifications are unread in its name, and shows no badge at zero.
 * @whererun [CLIENT]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render } from "../../_helpers/render";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/overview",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const { NotificationBell } = await import("@/components/shared/notification-bell");

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const mount = async (unread: number) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ unread })),
  );
  const r = render(
    <QueryClientProvider client={new QueryClient()}>
      <NotificationBell />
    </QueryClientProvider>,
  );
  const link = () => r.container.querySelector("a") as HTMLAnchorElement;
  // The count arrives with the first fetch.
  await vi.waitFor(() => expect(vi.mocked(fetch)).toHaveBeenCalled());
  await act(() => new Promise((res) => setTimeout(res, 10)));
  return link();
};

describe("NotificationBell", () => {
  test("the unread count is in the link's name", async () => {
    const link = await mount(3);
    expect(link.getAttribute("aria-label")).toBe("Notifications, 3 unread");
    expect(link.getAttribute("href")).toContain("/notifications");
  });

  test("nothing unread: plain name, no badge", async () => {
    const link = await mount(0);
    expect(link.getAttribute("aria-label")).toBe("Notifications");
    expect(link.textContent).not.toMatch(/\d/);
  });
});
