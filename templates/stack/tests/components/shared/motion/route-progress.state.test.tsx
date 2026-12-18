/**
 * @file route-progress.state.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Route progress: a link click starts the bar and a new pathname finishes it.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { act, render, stubMedia } from "../../../_helpers/render";

let pathname = "/overview";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));
const { RouteProgress } = await import("@/components/shared/motion/route-progress");

describe("RouteProgress", () => {
  test("finishes when the pathname changes", () => {
    stubMedia();
    const view = render(
      <div>
        <RouteProgress />
        <a href="/users">Users</a>
      </div>,
    );
    const bar = () => view.container.querySelector("[data-active]");
    act(() =>
      (view.container.querySelector("a") as HTMLAnchorElement).dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }),
      ),
    );
    expect(bar()?.getAttribute("data-active")).toBe("true");
    pathname = "/users";
    view.rerender(
      <div>
        <RouteProgress />
        <a href="/users">Users</a>
      </div>,
    );
    expect(bar()?.getAttribute("data-active")).toBe("false");
    view.unmount();
  });
});
